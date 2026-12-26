import orderModel from "../models/order.model.js"
import { config } from "../config/config.js"
import { paymentService } from "../services/payment.service.js"
import { placeOrder, confirmPayment, cancelOrder, advanceOrder } from "../services/order.service.js"
import { AppError } from "../utils/app-error.js"

const PAGE_SIZE = 10

/** Hides checkouts that were opened but never paid for. */
const visible = { $nor: [ { status: "pending", "payment.status": "pending" } ] }

async function listOrders(filter, page) {
    const [ orders, total ] = await Promise.all([
        orderModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
        orderModel.countDocuments(filter)
    ])
    return { orders, total, page, pages: Math.ceil(total / PAGE_SIZE) }
}

const pageOf = (req) => Math.min(Math.max(Number.parseInt(req.query.page, 10) || 1, 1), 1000)

export const createOrder = async (req, res) => {
    const { addressId, paymentMethod, couponCode } = req.body
    const { order, razorpayOrder } = await placeOrder({ user: req.user, addressId, paymentMethod, couponCode })

    res.status(201).json({
        success: true,
        order,
        // The key comes from the server so it always matches the account that created the order
        razorpay: razorpayOrder && {
            key: config.RAZORPAY_KEY_ID,
            orderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency
        }
    })
}

export const verifyPayment = async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body

    const isOwnOrder = await orderModel.exists({ "payment.razorpayOrderId": razorpay_order_id, user: req.user._id })
    if (!isOwnOrder) throw new AppError(404, "Order not found")

    // A bad signature changes nothing, so a real payment for the same order can still go through
    if (!paymentService.isSignatureValid({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature
    })) {
        throw new AppError(400, "Payment verification failed")
    }

    const order = await confirmPayment({ razorpayOrderId: razorpay_order_id, razorpayPaymentId: razorpay_payment_id })
    res.status(200).json({ success: true, order })
}

/** Confirms orders even when the customer closes the tab right after paying. */
export const razorpayWebhook = async (req, res) => {
    const signature = req.get("x-razorpay-signature")

    if (!config.RAZORPAY_WEBHOOK_SECRET) throw new AppError(404, "Route not found")
    if (!req.rawBody || !signature || !paymentService.isWebhookValid(req.rawBody, signature)) {
        throw new AppError(400, "Invalid signature")
    }

    const payment = req.body.payload?.payment?.entity
    if ([ "payment.captured", "order.paid" ].includes(req.body.event) && payment?.order_id) {
        await confirmPayment({ razorpayOrderId: payment.order_id, razorpayPaymentId: payment.id })
    }

    res.status(200).json({ success: true })
}

export const getMyOrders = async (req, res) => {
    res.status(200).json({ success: true, ...await listOrders({ user: req.user._id, ...visible }, pageOf(req)) })
}

export const getMyOrder = async (req, res) => {
    const order = await orderModel.findOne({ _id: req.params.orderId, user: req.user._id }).lean()
    if (!order) throw new AppError(404, "Order not found")
    res.status(200).json({ success: true, order })
}

export const cancelMyOrder = async (req, res) => {
    const order = await cancelOrder({ orderId: req.params.orderId, userId: req.user._id })
    res.status(200).json({ success: true, order })
}

/** Public, so it needs both the number and the email, and never returns the street address or phone. */
export const trackOrder = async (req, res) => {
    const order = await orderModel.findOne({
        orderNumber: req.query.orderNumber.toUpperCase().replace(/^#/, ""),
        email: req.query.email.toLowerCase(),
        ...visible
    }).lean()
    if (!order) throw new AppError(404, "No order matches that number and email")

    const { orderNumber, status, statusHistory, createdAt, items, address } = order
    res.status(200).json({
        success: true,
        order: {
            orderNumber,
            status,
            statusHistory,
            createdAt,
            destination: `${address.city}, ${address.state}`,
            items: items.map(({ _id, title, image, quantity, attributes, status, carrier, trackingNumber }) =>
                ({ _id, title, image, quantity, attributes, status, carrier, trackingNumber }))
        }
    })
}

/** Sellers see only their own items; admins see everything. */
export const getSalesOrders = async (req, res) => {
    const isAdmin = req.user.role === "admin"
    const filter = isAdmin ? { ...visible } : { "items.seller": req.user._id, ...visible }
    if ([ "confirmed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled" ].includes(req.query.status)) {
        filter.status = req.query.status
    }

    const result = await listOrders(filter, pageOf(req))

    if (!isAdmin) {
        result.orders = result.orders.map((order) => ({
            ...order,
            items: order.items.filter((item) => item.seller.equals(req.user._id)),
            // Another seller's items may be in the same order, so its totals are not this seller's
            email: undefined, subtotal: undefined, discount: undefined, shipping: undefined, total: undefined
        }))
    }

    res.status(200).json({ success: true, ...result })
}

export const updateOrderStatus = async (req, res) => {
    const { status, carrier, trackingNumber } = req.body
    await advanceOrder({
        orderId: req.params.orderId,
        sellerId: req.user.role === "admin" ? null : req.user._id,
        status,
        carrier,
        trackingNumber
    })
    res.status(200).json({ success: true, message: "Order updated" })
}

export const getSalesSummary = async (req, res) => {
    const isAdmin = req.user.role === "admin"
    const mine = isAdmin ? {} : { "items.seller": req.user._id }
    const since = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000)
    const revenue = { $sum: { $multiply: [ "$items.price.amount", "$items.quantity" ] } }
    const units = { $sum: "$items.quantity" }

    const [ result ] = await orderModel.aggregate([
        { $match: { ...mine, status: { $nin: [ "pending", "cancelled" ] } } },
        { $unwind: "$items" },
        { $match: mine },
        {
            $facet: {
                totals: [
                    { $group: { _id: "$currency", revenue, units, orders: { $addToSet: "$_id" } } },
                    { $project: { _id: 0, currency: "$_id", revenue: 1, units: 1, orders: { $size: "$orders" } } },
                    { $sort: { orders: -1 } }
                ],
                daily: [
                    { $match: { createdAt: { $gte: since } } },
                    {
                        $group: {
                            _id: {
                                currency: "$currency",
                                day: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: "Asia/Kolkata" } }
                            },
                            revenue
                        }
                    },
                    { $project: { _id: 0, currency: "$_id.currency", day: "$_id.day", revenue: 1 } },
                    { $sort: { day: 1 } }
                ],
                top: [
                    { $group: { _id: "$items.product", title: { $last: "$items.title" }, image: { $last: "$items.image" }, units } },
                    { $sort: { units: -1, _id: 1 } },
                    { $limit: 5 }
                ],
                open: [
                    { $match: { "items.status": { $in: [ "confirmed", "processing" ] } } },
                    { $group: { _id: "$_id" } },
                    { $count: "count" }
                ]
            }
        }
    ])

    res.status(200).json({
        success: true,
        totals: result.totals,
        daily: result.daily,
        top: result.top,
        toShip: result.open[ 0 ]?.count || 0
    })
}
