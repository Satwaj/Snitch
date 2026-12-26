// Set before anything imports config, so tests can never reach the database or accounts in .env
Object.assign(process.env, {
    NODE_ENV: "test",
    MONGO_URI: "mongodb://127.0.0.1:1/unused",
    JWT_SECRET: "test-secret",
    GOOGLE_CLIENT_ID: "test",
    GOOGLE_CLIENT_SECRET: "test",
    GOOGLE_REDIRECT_URI: "http://localhost/callback",
    IMAGEKIT_PRIVATE_KEY: "test",
    RAZORPAY_KEY_ID: "rzp_test_unit",
    RAZORPAY_KEY_SECRET: "unit-secret",
    RAZORPAY_WEBHOOK_SECRET: "hook-secret",
    CLIENT_URL: "http://localhost:5173",
    ALLOWED_ORIGINS: "",
    SHIPPING_FEE: "99",
    FREE_SHIPPING_ABOVE: "15000"
})

const { MongoMemoryServer } = await import("mongodb-memory-server")
const { default: mongoose } = await import("mongoose")
const { default: app } = await import("../src/app.js")
const { default: userModel } = await import("../src/models/user.model.js")
const { default: productModel } = await import("../src/models/product.model.js")
const { default: orderModel } = await import("../src/models/order.model.js")

let mongo, server, base

export async function start() {
    mongo = await MongoMemoryServer.create()
    await mongoose.connect(mongo.getUri())
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
    server = app.listen(0)
    await new Promise((resolve) => server.once("listening", resolve))
    base = `http://127.0.0.1:${server.address().port}`
}

export async function stop() {
    server.close()
    await mongoose.disconnect()
    await mongo.stop()
}

/** A browser-like client that remembers its session cookie. */
export function client() {
    let cookie = ""
    return async (method, path, body, headers = {}) => {
        const response = await fetch(base + path, {
            method,
            headers: { ...(body && { "content-type": "application/json" }), cookie, ...headers },
            body: body && (typeof body === "string" ? body : JSON.stringify(body))
        })
        const set = response.headers.get("set-cookie")
        if (set) cookie = set.split(";")[ 0 ]
        return { status: response.status, headers: response.headers, body: await response.json() }
    }
}

let counter = 0

/** Sellers are approved unless a test says otherwise, because most tests are about something else. */
export async function signUp(role = "buyer", { sellerStatus = "approved" } = {}) {
    const email = `${role}${++counter}@example.test`
    const call = client()
    await call("POST", "/api/auth/register", { email, password: "secret1", fullname: "Test Person", isSeller: role === "seller" })
    if (role === "seller") await userModel.updateOne({ email }, { sellerStatus })
    const user = await userModel.findOne({ email })
    if (role === "admin") await userModel.updateOne({ email }, { role })
    return { call, user, email }
}

export const ADDRESS = {
    fullname: "Test Person", phone: "9876543210", line1: "1 Test Road",
    city: "Pune", state: "Maharashtra", postalCode: "411001", country: "India"
}

export async function withAddress(account) {
    const { body } = await account.call("POST", "/api/account/addresses", ADDRESS)
    return body.addressId
}

export async function makeProduct(seller, { amount = 1000, stock = [ 5 ], variantAmount = amount, ...rest } = {}) {
    return productModel.create({
        title: "Test Shirt", description: "A shirt", seller: seller._id,
        price: { amount, currency: "INR" },
        images: [ { url: "https://example.test/a.jpg" } ],
        variants: stock.map((count, index) => ({
            stock: count, attributes: { Size: [ "S", "M", "L" ][ index ] }, price: { amount: variantAmount, currency: "INR" }
        })),
        ...rest
    })
}

export const stockOf = async (product, index = 0) => (await productModel.findById(product._id)).variants[ index ].stock

export const cartPath = (action, product, index = 0) => `/api/cart/${action}/${product._id}/${product.variants[ index ]._id}`

export { orderModel, productModel, userModel }
