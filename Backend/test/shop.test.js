import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { start, stop, signUp, withAddress, makeProduct, cartPath, client, ADDRESS, productModel, userModel } from "./helpers.js"

const { toMinorUnits, roundMoney } = await import("../src/utils/money.js")
const { default: cartModel } = await import("../src/models/cart.model.js")

let seller
before(async () => { await start(); seller = await signUp("seller") })
after(stop)

test("amounts convert to whole paise", () => {
    assert.equal(toMinorUnits(19.99), 1999)
    assert.equal(toMinorUnits(1150.55), 115055)
    assert.equal(toMinorUnits(500, "JPY"), 500)
    assert.equal(roundMoney(1999.99 * 3), 5999.97)
})

test("an empty cart loads instead of crashing", async () => {
    const { call } = await signUp()
    const { status, body } = await call("GET", "/api/cart")
    assert.equal(status, 200)
    assert.deepEqual(body.cart.items, [])
    assert.equal(body.cart.total, 0)
})

test("two sizes of one product keep separate quantities", async () => {
    const product = await makeProduct(seller.user, { stock: [ 5, 5 ] })
    const { call } = await signUp()
    await call("POST", cartPath("add", product, 0), {})
    await call("POST", cartPath("add", product, 1), {})
    const { body } = await call("PATCH", cartPath("quantity/increment", product, 1))
    assert.deepEqual(body.cart.items.map((item) => item.quantity), [ 1, 2 ])
})

test("the cart charges the variant price and respects stock", async () => {
    const product = await makeProduct(seller.user, { amount: 1000, variantAmount: 1200, stock: [ 2 ] })
    const { call } = await signUp()
    const { body } = await call("POST", cartPath("add", product), { quantity: "2" })
    assert.equal(body.cart.subtotal, 2400)
    assert.equal(body.cart.items[ 0 ].previousAmount, null)
    assert.equal(body.cart.shipping, 99)
    assert.equal(body.cart.total, 2499)

    const over = await call("PATCH", cartPath("quantity/increment", product))
    assert.equal(over.status, 400)
    assert.match(over.body.message, /Only 2 left/)
    await call("PATCH", cartPath("quantity/decrement", product))
    assert.equal((await call("PATCH", cartPath("quantity/decrement", product))).status, 400)
    assert.equal((await call("DELETE", cartPath("remove", product))).body.cart.count, 0)
})

test("cart totals add up across prices, quantities and reductions", async () => {
    const own = await makeProduct(seller.user, { amount: 1000, variantAmount: 1299.5, stock: [ 9 ], compareAtAmount: 1500 })
    const plain = await makeProduct(seller.user, { amount: 499, stock: [ 9 ] })
    const { call, user } = await signUp()
    await call("POST", cartPath("add", own), { quantity: 3 })
    const { cart } = (await call("POST", cartPath("add", plain), { quantity: 2 })).body

    assert.deepEqual(cart.items.map((item) => item.lineTotal), [ 3898.5, 998 ])
    assert.equal(cart.subtotal, 4896.5)
    assert.equal(cart.savings, 601.5)
    assert.equal(cart.total, 4995.5)

    // As saved by the old version: the base price on a variant that has its own
    await cartModel.updateOne({ user: user._id }, { "items.0.price.amount": 1000 })
    assert.equal((await call("GET", "/api/cart")).body.cart.items[ 0 ].previousAmount, null)
    // A real change is still announced
    await cartModel.updateOne({ user: user._id }, { "items.0.price.amount": 1100 })
    assert.equal((await call("GET", "/api/cart")).body.cart.items[ 0 ].previousAmount, 1100)
})

test("a signed-out cart is priced, then merged without exceeding stock", async () => {
    const product = await makeProduct(seller.user, { stock: [ 3 ] })
    const line = { productId: product._id, variantId: product.variants[ 0 ]._id, quantity: 2 }
    const preview = await client()("POST", "/api/cart/preview", { items: [ line ] })
    assert.equal(preview.body.cart.subtotal, 2000)

    const { call } = await signUp()
    await call("POST", cartPath("add", product), { quantity: 2 })
    const merged = await call("POST", "/api/cart/merge", { items: [ line, { ...line, productId: "a".repeat(24) } ] })
    assert.equal(merged.status, 200)
    assert.equal(merged.body.cart.items[ 0 ].quantity, 3)
})

test("CORS allows PATCH from the shop and refuses other sites", async () => {
    const preflight = (origin) => fetchPreflight(origin)
    const ours = await preflight("http://localhost:5173")
    assert.match(ours.headers.get("access-control-allow-methods"), /PATCH/)
    const theirs = await client()("POST", "/api/auth/logout", undefined, { origin: "https://evil.vercel.app" })
    assert.equal(theirs.status, 403)

    async function fetchPreflight(origin) {
        const response = await client()("GET", "/health", undefined, { origin })
        assert.equal(response.headers.get("access-control-allow-origin"), origin)
        const { default: app } = await import("../src/app.js")
        const server = app.listen(0)
        await new Promise((resolve) => server.once("listening", resolve))
        const result = await fetch(`http://127.0.0.1:${server.address().port}/api/cart/x`, {
            method: "OPTIONS", headers: { origin, "access-control-request-method": "PATCH" }
        })
        server.close()
        return result
    }
})

test("isSeller \"false\" makes a buyer, and buyers cannot sell", async () => {
    const call = client()
    const { body } = await call("POST", "/api/auth/register",
        { email: "Mixed.Case@Example.test", password: "secret1", fullname: "Some Body", isSeller: "false" })
    assert.equal(body.user.role, "buyer")
    assert.equal(body.token, undefined)
    assert.equal(body.user.password, undefined)
    assert.equal((await call("GET", "/api/products/seller")).status, 403)
    assert.equal((await client()("POST", "/api/auth/login", { email: "mixed.case@example.test", password: "secret1" })).status, 200)
})

test("signing up without a phone works even when others have none", async () => {
    const results = [ await signUp(), await signUp() ]
    assert.ok(results.every(({ user }) => user))
})

test("a Google account signing in with a password gets a clear error", async () => {
    await userModel.create({ email: "g@example.test", googleId: "1", fullname: "Google User" })
    const { status } = await client()("POST", "/api/auth/login", { email: "g@example.test", password: "whatever" })
    assert.equal(status, 400)
})

test("changing the password needs the current one", async () => {
    const { call, email } = await signUp()
    assert.equal((await call("POST", "/api/auth/change-password", { currentPassword: "wrong", newPassword: "secret2" })).status, 400)
    assert.equal((await call("POST", "/api/auth/change-password", { currentPassword: "secret1", newPassword: "secret2" })).status, 200)
    assert.equal((await client()("POST", "/api/auth/login", { email, password: "secret2" })).status, 200)
})

test("editing the profile keeps the password working", async () => {
    const { call, email } = await signUp()
    const { body } = await call("PATCH", "/api/auth/me", { fullname: "New Name", contact: "9876500000" })
    assert.equal(body.user.fullname, "New Name")
    assert.equal((await client()("POST", "/api/auth/login", { email, password: "secret1" })).status, 200)
})

test("one address is always the default", async () => {
    const account = await signUp()
    const first = await withAddress(account)
    const second = (await account.call("POST", "/api/account/addresses", { ...ADDRESS, isDefault: true })).body
    assert.deepEqual(second.addresses.map((address) => address.isDefault), [ false, true ])
    const { body } = await account.call("DELETE", `/api/account/addresses/${second.addressId}`)
    assert.deepEqual(body.user.addresses.map(({ _id, isDefault }) => [ _id, isDefault ]), [ [ first, true ] ])
})

test("search, filters and pages", async () => {
    await productModel.deleteMany({})
    await makeProduct(seller.user, { title: "Blue Coat (long)", category: "Outerwear", amount: 5000, stock: [ 0, 3 ] })
    await makeProduct(seller.user, { title: "White Tee", category: "Essentials", amount: 900, stock: [ 4 ] })
    await makeProduct(seller.user, { title: "Black Tee", category: "Essentials", amount: 700, stock: [ 0 ] })
    const titles = async (query) => (await client()("GET", `/api/products?${query}`)).body.products?.map((product) => product.title)

    assert.deepEqual(await titles("q=tee&sort=price-asc"), [ "Black Tee", "White Tee" ])
    assert.deepEqual(await titles("q=(long)"), [ "Blue Coat (long)" ], "search text is not a pattern")
    assert.deepEqual(await titles("category=Essentials&inStock=true"), [ "White Tee" ])
    assert.deepEqual(await titles("size=S&inStock=true"), [ "White Tee" ], "the coat has S, but not in stock")
    assert.deepEqual(await titles("size=m"), [ "Blue Coat (long)" ])
    assert.deepEqual(await titles("minPrice=800&maxPrice=1000"), [ "White Tee" ])
    const page = await client()("GET", "/api/products?limit=2&page=2")
    assert.deepEqual([ page.body.products.length, page.body.total, page.body.pages ], [ 1, 3, 2 ])
    assert.equal((await client()("GET", "/api/products?limit=9999")).status, 400)
})

test("sellers edit stock and price; custom variant prices stay", async () => {
    const product = await makeProduct(seller.user, { stock: [ 1, 1 ] })
    const url = `/api/products/${product._id}`
    await seller.call("PATCH", `${url}/variants/${product.variants[ 1 ]._id}`, { stock: 7, priceAmount: 1500 })
    const { body } = await seller.call("PATCH", url, { priceAmount: 1100 })
    assert.deepEqual(body.product.variants.map((variant) => [ variant.stock, variant.price.amount ]), [ [ 1, 1100 ], [ 7, 1500 ] ])
    assert.equal((await (await signUp("seller")).call("PATCH", url, { priceAmount: 1 })).status, 404)
    assert.equal((await seller.call("PATCH", `${url}/variants/${product.variants[ 1 ]._id}`, { stock: -1 })).status, 400)
})

test("only buyers can review, once, and the average follows", async () => {
    const product = await makeProduct(seller.user, { stock: [ 9 ] })
    const url = `/api/products/${product._id}/reviews`
    const buyer = await signUp()
    const review = { rating: 5, comment: "Lovely fit" }
    assert.equal((await buyer.call("PUT", url, review)).status, 403)

    const addressId = await withAddress(buyer)
    await buyer.call("POST", cartPath("add", product), {})
    await buyer.call("POST", "/api/orders", { addressId, paymentMethod: "cod" })
    await buyer.call("PUT", url, review)
    await buyer.call("PUT", url, { rating: 3, comment: "Shrunk in the wash" })
    const { rating } = await productModel.findById(product._id)
    assert.deepEqual([ rating.average, rating.count ], [ 3, 1 ])
    await buyer.call("DELETE", url)
    assert.equal((await productModel.findById(product._id)).rating.count, 0)
})

test("wishlist adds once and removes", async () => {
    const product = await makeProduct(seller.user)
    const { call } = await signUp()
    await call("PUT", `/api/account/wishlist/${product._id}`)
    assert.equal((await call("PUT", `/api/account/wishlist/${product._id}`)).body.wishlist.length, 1)
    assert.equal((await call("GET", "/api/account/wishlist")).body.products.length, 1)
    assert.equal((await call("DELETE", `/api/account/wishlist/${product._id}`)).body.wishlist.length, 0)
})

test("bad identifiers and unknown routes answer in JSON", async () => {
    assert.equal((await client()("GET", "/api/products/detail/nope")).status, 400)
    assert.equal((await client()("GET", "/api/nothing")).status, 404)
})
