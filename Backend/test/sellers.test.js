import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { start, stop, signUp, withAddress, makeProduct, cartPath, client, userModel } from "./helpers.js"

let admin, buyer
before(async () => { await start(); admin = await signUp("admin"); buyer = await signUp() })
after(stop)

const titles = async (call = client()) => (await call("GET", "/api/products")).body.products.map((product) => product.title)
const detail = (call, product) => call("GET", `/api/products/detail/${product._id}`)
const decide = (seller, status) => admin.call("PATCH", `/api/sellers/${seller.user._id}`, { status })

test("a new seller starts as pending and cannot choose otherwise", async () => {
    const call = client()
    const { body } = await call("POST", "/api/auth/register", {
        email: "new@example.test", password: "secret1", fullname: "New Seller", isSeller: true, sellerStatus: "approved"
    })
    assert.equal(body.user.sellerStatus, "pending")
})

test("products appear only after approval and vanish when the seller is blocked", async () => {
    const seller = await signUp("seller", { sellerStatus: "pending" })
    const product = await makeProduct(seller.user, { title: "Waiting Shirt" })
    await buyer.call("PUT", `/api/account/wishlist/${product._id}`)

    assert.ok(!(await titles()).includes("Waiting Shirt"))
    assert.equal((await detail(client(), product)).status, 404)
    assert.equal((await detail(buyer.call, product)).status, 404)
    assert.equal((await detail(seller.call, product)).status, 200, "the seller can preview it")
    assert.equal((await detail(admin.call, product)).status, 200, "so can an admin")
    assert.equal((await buyer.call("POST", cartPath("add", product), {})).status, 404)
    assert.equal((await buyer.call("GET", "/api/account/wishlist")).body.products.length, 0)

    await decide(seller, "approved")
    assert.ok((await titles()).includes("Waiting Shirt"))
    assert.equal((await buyer.call("POST", cartPath("add", product), {})).status, 200)

    await decide(seller, "blocked")
    assert.ok(!(await titles()).includes("Waiting Shirt"))
    assert.equal((await buyer.call("GET", "/api/cart")).body.cart.items.length, 0, "also leaves carts")
    const addressId = await withAddress(buyer)
    assert.equal((await buyer.call("POST", "/api/orders", { addressId, paymentMethod: "cod" })).status, 400)
})

test("a blocked seller cannot change products but can ship what was ordered", async () => {
    const seller = await signUp("seller")
    const product = await makeProduct(seller.user)
    const customer = await signUp()
    const addressId = await withAddress(customer)
    await customer.call("POST", cartPath("add", product), {})
    const { order } = (await customer.call("POST", "/api/orders", { addressId, paymentMethod: "cod" })).body

    await decide(seller, "blocked")
    assert.equal((await seller.call("PATCH", `/api/products/${product._id}`, { title: "Changed" })).status, 403)
    assert.equal((await seller.call("POST", `/api/products/${product._id}/delete`)).status, 403)
    assert.equal((await seller.call("PATCH", `/api/orders/${order._id}/status`, { status: "shipped" })).status, 200)
})

test("sellers from before approval existed keep selling", async () => {
    const seller = await signUp("seller")
    await userModel.updateOne({ _id: seller.user._id }, { $unset: { sellerStatus: 1 } })
    await makeProduct(seller.user, { title: "Old Seller Shirt" })
    assert.ok((await titles()).includes("Old Seller Shirt"))
    const { sellers } = (await admin.call("GET", "/api/sellers")).body
    assert.equal(sellers.find(({ _id }) => _id === seller.user._id.toString()).sellerStatus, "approved")
})

test("admins see, edit and delete every product", async () => {
    const seller = await signUp("seller")
    const product = await makeProduct(seller.user, { title: "Someone Else's" })
    const listed = (await admin.call("GET", "/api/products/seller")).body.products.find(({ _id }) => _id === product._id.toString())
    assert.equal(listed.seller.fullname, "Test Person")
    assert.equal(listed.seller.password, undefined)

    const other = await signUp("seller")
    assert.equal((await other.call("GET", "/api/products/seller")).body.products.length, 0)
    assert.equal((await other.call("POST", `/api/products/${product._id}/delete`)).status, 404)
    assert.equal((await admin.call("PATCH", `/api/products/${product._id}`, { title: "Tidied" })).body.product.title, "Tidied")
    assert.equal((await admin.call("POST", `/api/products/${product._id}/delete`)).status, 200)
})

test("only admins manage sellers, waiting ones first", async () => {
    const waiting = await signUp("seller", { sellerStatus: "pending" })
    assert.equal((await waiting.call("PATCH", `/api/sellers/${waiting.user._id}`, { status: "approved" })).status, 403)
    assert.equal((await buyer.call("GET", "/api/sellers")).status, 403)
    assert.equal((await client()("GET", "/api/sellers")).status, 401)
    assert.equal((await admin.call("GET", "/api/sellers")).body.sellers[ 0 ].sellerStatus, "pending")
    assert.equal((await admin.call("PATCH", `/api/sellers/${buyer.user._id}`, { status: "approved" })).status, 404, "buyers are not sellers")
    assert.equal((await decide(waiting, "nonsense")).status, 400)
})
