import { after, before, beforeEach, mock, test } from "node:test"
import assert from "node:assert/strict"
import crypto from "node:crypto"
import { start, stop, signUp, withAddress, makeProduct, stockOf, cartPath, orderModel, client } from "./helpers.js"

const { paymentService } = await import("../src/services/payment.service.js")
const { default: couponModel } = await import("../src/models/coupon.model.js")

let seller, orderRequests, refunds, failRefunds

before(async () => {
    await start()
    seller = await signUp("seller")
    mock.method(paymentService, "createOrder", async ({ amount, currency, receipt }) => {
        orderRequests.push({ amount, currency, receipt })
        return { id: `order_${crypto.randomUUID()}`, amount: Math.round(amount * 100), currency }
    })
    mock.method(paymentService, "refund", async (paymentId, details) => {
        refunds.push({ paymentId, ...details })
        if (failRefunds) throw new Error("Razorpay is down")
    })
})
after(stop)
beforeEach(() => { orderRequests = []; refunds = []; failRefunds = false })

const sign = (orderId, paymentId) =>
    crypto.createHmac("sha256", "unit-secret").update(`${orderId}|${paymentId}`).digest("hex")

async function shopper(product, quantity = 1) {
    const buyer = await signUp()
    const addressId = await withAddress(buyer)
    await buyer.call("POST", cartPath("add", product), { quantity })
    return { ...buyer, addressId }
}

async function checkout(buyer, paymentMethod = "razorpay", extra = {}) {
    return buyer.call("POST", "/api/orders", { addressId: buyer.addressId, paymentMethod, ...extra })
}

const pay = (buyer, orderId, paymentId = `pay_${crypto.randomUUID()}`) => buyer.call("POST", "/api/orders/verify", {
    razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: sign(orderId, paymentId)
})

test("paying online confirms the order, takes stock and empties the cart", async () => {
    const product = await makeProduct(seller.user, { stock: [ 5 ] })
    const buyer = await shopper(product, 2)

    const { status, body } = await checkout(buyer)
    assert.equal(status, 201)
    assert.equal(body.razorpay.key, "rzp_test_unit")
    assert.equal(body.razorpay.amount, 209900) // 2 x 1000 + 99 shipping, in paise
    assert.equal(await stockOf(product), 5, "stock is untouched until payment")
    assert.equal((await buyer.call("GET", "/api/orders")).body.total, 0, "unpaid checkouts are hidden")

    const paid = await pay(buyer, body.razorpay.orderId)
    assert.equal(paid.status, 200)
    assert.equal(paid.body.order.status, "confirmed")
    assert.equal(paid.body.order.payment.status, "paid")
    assert.equal(await stockOf(product), 3)
    assert.equal((await buyer.call("GET", "/api/cart")).body.cart.items.length, 0)
    assert.equal((await buyer.call("GET", "/api/orders")).body.total, 1)
})

test("a forged signature is refused and does not block the real payment", async () => {
    const product = await makeProduct(seller.user)
    const buyer = await shopper(product)
    const { orderId } = (await checkout(buyer)).body.razorpay

    const forged = await buyer.call("POST", "/api/orders/verify", {
        razorpay_order_id: orderId, razorpay_payment_id: "pay_fake", razorpay_signature: "0".repeat(64)
    })
    assert.equal(forged.status, 400)
    assert.equal(await stockOf(product), 5)
    assert.equal((await pay(buyer, orderId)).body.order.status, "confirmed")
})

test("payment details must be strings, and must be your own order", async () => {
    const product = await makeProduct(seller.user)
    const buyer = await shopper(product)
    const { orderId } = (await checkout(buyer)).body.razorpay

    const injected = await buyer.call("POST", "/api/orders/verify", {
        razorpay_order_id: { $ne: null }, razorpay_payment_id: "x", razorpay_signature: "x"
    })
    assert.equal(injected.status, 400)
    assert.equal((await pay(await signUp(), orderId)).status, 404)
})

test("browser and webhook arriving together only confirm once", async () => {
    const product = await makeProduct(seller.user, { stock: [ 5 ] })
    const buyer = await shopper(product, 2)
    const { orderId } = (await checkout(buyer)).body.razorpay

    const payload = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_1", order_id: orderId } } } })
    const signature = crypto.createHmac("sha256", "hook-secret").update(payload).digest("hex")
    const hook = () => client()("POST", "/api/orders/webhook", payload, { "x-razorpay-signature": signature })

    const results = await Promise.all([ pay(buyer, orderId, "pay_1"), hook(), hook() ])
    assert.deepEqual(results.map((result) => result.status), [ 200, 200, 200 ])
    assert.equal(await stockOf(product), 3)

    const order = await orderModel.findOne({ "payment.razorpayOrderId": orderId })
    assert.equal(order.statusHistory.length, 1)
})

test("a webhook with a bad signature is refused", async () => {
    const result = await client()("POST", "/api/orders/webhook", { event: "order.paid" }, { "x-razorpay-signature": "nope" })
    assert.equal(result.status, 400)
})

test("selling out during payment refunds the customer instead of overselling", async () => {
    const product = await makeProduct(seller.user, { stock: [ 1 ] })
    const [ first, second ] = [ await shopper(product), await shopper(product) ]
    const a = (await checkout(first)).body.razorpay.orderId
    const b = (await checkout(second)).body.razorpay.orderId

    const outcomes = (await Promise.all([ pay(first, a), pay(second, b) ])).map((result) => result.body.order)
    assert.deepEqual(outcomes.map((order) => order.status).sort(), [ "cancelled", "confirmed" ])
    assert.equal(outcomes.find((order) => order.status === "cancelled").payment.status, "refunded")
    assert.equal(refunds.length, 1)
    assert.equal(await stockOf(product), 0)
})

test("cash on delivery confirms straight away and is paid once delivered", async () => {
    const product = await makeProduct(seller.user, { stock: [ 2 ] })
    const buyer = await shopper(product)
    const { body } = await checkout(buyer, "cod")
    assert.equal(body.order.status, "confirmed")
    assert.equal(body.order.payment.status, "pending")
    assert.equal(orderRequests.length, 0)
    assert.equal(await stockOf(product), 1)

    await seller.call("PATCH", `/api/orders/${body.order._id}/status`, { status: "delivered" })
    const order = await orderModel.findById(body.order._id)
    assert.equal(order.status, "delivered")
    assert.equal(order.payment.status, "paid")
})

test("two shoppers racing for the last piece with cash on delivery", async () => {
    const product = await makeProduct(seller.user, { stock: [ 1 ] })
    const buyers = [ await shopper(product), await shopper(product) ]
    const results = await Promise.all(buyers.map((buyer) => checkout(buyer, "cod")))
    assert.deepEqual(results.map((result) => result.status).sort(), [ 201, 409 ])
    assert.equal(await stockOf(product), 0)
})

test("cancelling returns stock and refunds; a failed refund is recorded", async () => {
    const product = await makeProduct(seller.user, { stock: [ 5 ] })
    const buyer = await shopper(product, 2)
    const { orderId } = (await checkout(buyer)).body.razorpay
    const { order } = (await pay(buyer, orderId)).body

    failRefunds = true
    const cancelled = await buyer.call("POST", `/api/orders/${order._id}/cancel`)
    assert.equal(cancelled.body.order.status, "cancelled")
    assert.equal(cancelled.body.order.payment.status, "refund_pending")
    assert.equal(await stockOf(product), 5)
    assert.equal((await buyer.call("POST", `/api/orders/${order._id}/cancel`)).status, 409, "cannot cancel twice")
    assert.equal(refunds.length, 1)
    assert.equal(await stockOf(product), 5)
})

test("each seller ships only their own items", async () => {
    const other = await signUp("seller")
    const [ mine, theirs ] = [ await makeProduct(seller.user), await makeProduct(other.user) ]
    const buyer = await shopper(mine)
    await buyer.call("POST", cartPath("add", theirs), {})
    const { order } = (await checkout(buyer, "cod")).body
    const url = `/api/orders/${order._id}/status`

    await seller.call("PATCH", url, { status: "shipped", carrier: "BlueDart", trackingNumber: "BD1" })
    let saved = await orderModel.findById(order._id)
    assert.deepEqual(saved.items.map((item) => item.status).sort(), [ "confirmed", "shipped" ])
    assert.equal(saved.status, "confirmed", "the order waits for its slowest item")
    assert.equal((await buyer.call("POST", `/api/orders/${order._id}/cancel`)).status, 409, "part of it has shipped")
    assert.equal((await seller.call("PATCH", url, { status: "processing" })).status, 409, "cannot go backwards")

    await other.call("PATCH", url, { status: "shipped" })
    saved = await orderModel.findById(order._id)
    assert.equal(saved.status, "shipped")

    const visible = (await other.call("GET", "/api/orders/sales")).body.orders[ 0 ]
    assert.equal(visible.items.length, 1)
    assert.equal(visible.total, undefined)
    assert.equal((await buyer.call("PATCH", url, { status: "delivered" })).status, 403)
    assert.equal((await (await signUp("seller")).call("PATCH", url, { status: "delivered" })).status, 404)
})

test("coupons are checked on the server and work once per customer", async () => {
    await couponModel.create({ code: "TEN", type: "percent", value: 10, maxDiscount: 150 })
    const product = await makeProduct(seller.user, { stock: [ 9 ] })
    const buyer = await shopper(product, 2)

    const preview = await buyer.call("POST", "/api/coupons/preview", { code: "ten" })
    assert.equal(preview.body.discount, 150, "capped by maxDiscount")
    const { order } = (await checkout(buyer, "cod", { couponCode: "ten" })).body
    assert.equal(order.total, 1949)
    assert.equal((await couponModel.findOne({ code: "TEN" })).usedCount, 1)

    await buyer.call("POST", cartPath("add", product), {})
    assert.equal((await checkout(buyer, "cod", { couponCode: "TEN" })).status, 400)
    assert.equal((await checkout(buyer, "cod", { couponCode: "NOPE" })).status, 400)
})

test("only admins manage coupons, and unsafe ones are refused", async () => {
    const admin = await signUp("admin")
    assert.equal((await seller.call("POST", "/api/coupons", { code: "FREE", type: "percent", value: 10 })).status, 403)
    assert.equal((await admin.call("POST", "/api/coupons", { code: "FREE", type: "percent", value: 100 })).status, 400)
    assert.equal((await admin.call("POST", "/api/coupons", { code: "FLAT", type: "flat", value: 500 })).status, 400)
    assert.equal((await admin.call("POST", "/api/coupons", { code: "FLAT", type: "flat", value: 500, minSubtotal: 1000 })).status, 201)
    // Filtering by status once must not leak into later unfiltered requests
    await admin.call("GET", "/api/orders/sales?status=cancelled")
    const all = await admin.call("GET", "/api/orders/sales")
    assert.ok(all.body.orders.some((order) => order.status !== "cancelled"))
})

test("tracking needs the matching email and reveals no private details", async () => {
    const product = await makeProduct(seller.user)
    const buyer = await shopper(product)
    const { order } = (await checkout(buyer, "cod")).body

    const wrong = await client()("GET", `/api/orders/track?orderNumber=${order.orderNumber}&email=someone@example.test`)
    assert.equal(wrong.status, 404)
    const found = await client()("GET", `/api/orders/track?orderNumber=${order.orderNumber.toLowerCase()}&email=${buyer.email}`)
    assert.equal(found.status, 200)
    assert.equal(found.body.order.destination, "Pune, Maharashtra")
    assert.ok(!JSON.stringify(found.body).includes("9876543210"))
    assert.ok(!JSON.stringify(found.body).includes("Test Road"))
    assert.equal((await (await signUp()).call("GET", `/api/orders/${order._id}`)).status, 404)
})

test("the sales summary counts only the seller's own sales", async () => {
    const shop = await signUp("seller")
    const product = await makeProduct(shop.user, { stock: [ 9 ] })
    const other = await makeProduct(seller.user, { amount: 5000 })
    const buyer = await shopper(product, 3)
    await buyer.call("POST", cartPath("add", other), {})
    await checkout(buyer, "cod")

    const { body } = await shop.call("GET", "/api/orders/sales/summary")
    assert.deepEqual(body.totals, [ { currency: "INR", revenue: 3000, units: 3, orders: 1 } ])
    assert.equal(body.daily.length, 1)
    assert.equal(body.top[ 0 ].units, 3)
    assert.equal(body.toShip, 1)
})
