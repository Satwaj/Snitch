import crypto from "node:crypto"
import cartModel from "../models/cart.model.js"
import couponModel from "../models/coupon.model.js"
import orderModel, { FULFILMENT_STEPS } from "../models/order.model.js"
import productModel from "../models/product.model.js"
import { getCartDetails } from "../dao/cart.dao.js"
import { priceOrder } from "./pricing.service.js"
import { paymentService } from "./payment.service.js"
import { AppError } from "../utils/app-error.js"

const newOrderNumber = () => `SN-${crypto.randomBytes(5).toString("hex").toUpperCase()}`

const changeStock = ({ product, variant, quantity }, direction) => productModel.updateOne(
    {
        _id: product,
        // $elemMatch keeps both conditions on the same variant, which `variants.$` relies on
        variants: { $elemMatch: { _id: variant, ...(direction < 0 && { stock: { $gte: quantity } }) } }
    },
    { $inc: { "variants.$.stock": direction * quantity, sold: -direction * quantity } }
)

const returnStock = (items) => Promise.all(items.map((item) => changeStock(item, 1)))

/** Takes stock for every item or for none. Safe against two customers buying the last piece. */
async function takeStock(items) {
    const taken = []

    for (const item of items) {
        const { modifiedCount } = await changeStock(item, -1)
        if (modifiedCount === 0) {
            await returnStock(taken)
            return false
        }
        taken.push(item)
    }

    return true
}

const confirmedUpdate = () => ({
    $set: { status: "confirmed", "items.$[].status": "confirmed" },
    $push: { statusHistory: { status: "confirmed" } }
})

/** Side effects shared by every order once it is certain: empty the cart and count the coupon. */
const settle = (order) => Promise.all([
    cartModel.updateOne({ user: order.user }, { $pull: { items: { variant: { $in: order.items.map((item) => item.variant) } } } }),
    order.couponCode && couponModel.updateOne({ code: order.couponCode }, { $inc: { usedCount: 1 } })
])

export async function placeOrder({ user, addressId, paymentMethod, couponCode }) {
    const address = user.addresses.id(addressId)?.toObject()
    if (!address) throw new AppError(400, "Choose a delivery address")

    const cart = await getCartDetails(user._id)
    if (cart.items.length === 0) throw new AppError(400, "Your cart is empty")

    const unavailable = cart.items.find((item) => !item.isAvailable)
    if (unavailable) {
        const { stock } = unavailable.variant
        throw new AppError(409, stock > 0
            ? `Only ${stock} of ${unavailable.product.title} left. Update your cart to continue.`
            : `${unavailable.product.title} is out of stock. Remove it to continue.`)
    }
    if (cart.items.some((item) => item.price.currency !== cart.currency)) {
        throw new AppError(400, "Your cart mixes currencies. Order those items separately.")
    }
    if (paymentMethod === "cod" && cart.currency !== "INR") {
        throw new AppError(400, "Cash on delivery is only available for INR orders")
    }

    const pricing = await priceOrder({ subtotal: cart.subtotal, currency: cart.currency, couponCode, userId: user._id })

    const draft = {
        ...pricing,
        orderNumber: newOrderNumber(),
        user: user._id,
        email: user.email.toLowerCase(),
        address,
        currency: cart.currency,
        couponCode: couponCode || undefined,
        items: cart.items.map((item) => ({
            product: item.product._id,
            variant: item.variant._id,
            seller: item.product.seller,
            title: item.product.title,
            image: item.image,
            attributes: item.variant.attributes,
            quantity: item.quantity,
            price: item.price
        }))
    }

    if (paymentMethod === "razorpay") {
        const razorpayOrder = await paymentService.createOrder({
            amount: pricing.total,
            currency: cart.currency,
            receipt: draft.orderNumber
        })
        const order = await orderModel.create({
            ...draft,
            payment: { method: "razorpay", razorpayOrderId: razorpayOrder.id }
        })
        return { order, razorpayOrder }
    }

    if (!await takeStock(draft.items)) {
        throw new AppError(409, "Something in your cart just sold out. Review your cart and try again.")
    }
    const order = await orderModel.create({
        ...draft,
        payment: { method: "cod" },
        status: "confirmed",
        items: draft.items.map((item) => ({ ...item, status: "confirmed" })),
        statusHistory: [ { status: "confirmed" } ]
    })
    await settle(order)
    return { order }
}

async function refundOrder(order) {
    let status = "refunded"
    try {
        await paymentService.refund(order.payment.razorpayPaymentId, { amount: order.total, currency: order.currency })
    } catch (error) {
        // Keep the record so it can be refunded from the Razorpay dashboard
        console.error(`Refund failed for ${order.orderNumber}`, error)
        status = "refund_pending"
    }
    return orderModel.findByIdAndUpdate(order._id, { "payment.status": status }, { returnDocument: "after" })
}

/**
 * Called by both the browser (verify) and Razorpay (webhook), possibly at the same moment.
 * The status condition lets exactly one of them do the work.
 */
export async function confirmPayment({ razorpayOrderId, razorpayPaymentId }) {
    const order = await orderModel.findOneAndUpdate(
        { "payment.razorpayOrderId": razorpayOrderId, status: "pending", "payment.status": "pending" },
        { $set: { "payment.status": "paid", "payment.razorpayPaymentId": razorpayPaymentId, "payment.paidAt": new Date() } },
        { returnDocument: "after" }
    )
    if (!order) return orderModel.findOne({ "payment.razorpayOrderId": razorpayOrderId })

    if (!await takeStock(order.items)) {
        // Sold out while the customer was paying: give the money back rather than oversell
        const cancelled = await orderModel.findByIdAndUpdate(order._id, {
            $set: { status: "cancelled", "items.$[].status": "cancelled", cancelReason: "Sold out during payment" },
            $push: { statusHistory: { status: "cancelled" } }
        }, { returnDocument: "after" })
        return refundOrder(cancelled)
    }

    const confirmed = await orderModel.findByIdAndUpdate(order._id, confirmedUpdate(), { returnDocument: "after" })
    await settle(confirmed)
    return confirmed
}

export async function cancelOrder({ orderId, userId }) {
    const order = await orderModel.findOneAndUpdate(
        {
            _id: orderId,
            user: userId,
            status: { $in: [ "confirmed", "processing" ] },
            "items.status": { $nin: [ "shipped", "out_for_delivery", "delivered" ] }
        },
        {
            $set: { status: "cancelled", "items.$[].status": "cancelled", cancelReason: "Cancelled by customer" },
            $push: { statusHistory: { status: "cancelled" } },
            // Makes a status update that a seller is saving right now fail instead of undoing this
            $inc: { __v: 1 }
        },
        { returnDocument: "after" }
    )
    if (!order) throw new AppError(409, "This order can no longer be cancelled")

    await returnStock(order.items)
    return order.payment.status === "paid" ? refundOrder(order) : order
}

/** Moves one seller's items (or all of them, for an admin) forward and updates the order to match. */
export async function advanceOrder({ orderId, sellerId, status, carrier, trackingNumber }) {
    const order = await orderModel.findOne({
        _id: orderId,
        status: { $in: FULFILMENT_STEPS },
        ...(sellerId && { "items.seller": sellerId })
    })
    if (!order) throw new AppError(404, "Order not found")

    const step = FULFILMENT_STEPS.indexOf(status)
    const items = order.items.filter((item) => !sellerId || item.seller.equals(sellerId))
    if (items.some((item) => FULFILMENT_STEPS.indexOf(item.status) > step)) {
        throw new AppError(409, "An order cannot move back to an earlier status")
    }

    for (const item of items) {
        item.status = status
        if (carrier) item.carrier = carrier
        if (trackingNumber) item.trackingNumber = trackingNumber
    }

    const overall = FULFILMENT_STEPS[ Math.min(...order.items.map((item) => FULFILMENT_STEPS.indexOf(item.status))) ]
    if (overall !== order.status) {
        order.status = overall
        order.statusHistory.push({ status: overall })
    }
    if (overall === "delivered" && order.payment.method === "cod" && order.payment.status === "pending") {
        order.payment.status = "paid"
        order.payment.paidAt = new Date()
    }

    return order.save()
}
