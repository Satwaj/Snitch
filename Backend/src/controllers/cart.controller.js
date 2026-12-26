import cartModel from "../models/cart.model.js";
import productModel from "../models/product.model.js";
import { buildCartView, getCartDetails } from "../dao/cart.dao.js";
import { isOnSale } from "../dao/product.dao.js";
import { MAX_QUANTITY } from "../validators/cart.validator.js";
import { AppError } from "../utils/app-error.js";

const sendCart = async (req, res, message) => {
    res.status(200).json({ success: true, message, cart: await getCartDetails(req.user._id) })
}

const findVariant = async (productId, variantId) => {
    const product = await productModel.findOne({ _id: productId, "variants._id": variantId }).lean()
    if (!product || !await isOnSale(productId)) throw new AppError(404, "This product is no longer available")

    const variant = product.variants.find((option) => option._id.toString() === variantId)
    // The variant's own price is what the customer pays, so that is what gets stored
    return { stock: variant.stock, price: variant.price?.amount ? variant.price : product.price }
}

// Both conditions must hold for the same line: a cart can contain two variants of one product
const lineOf = (user, productId, variantId) => ({
    user: user._id,
    items: { $elemMatch: { product: productId, variant: variantId } }
})

const quantityOf = async (user, productId, variantId) => {
    const cart = await cartModel.findOne(lineOf(user, productId, variantId), { "items.$": 1 }).lean()
    return cart?.items[ 0 ].quantity || 0
}

const assertStock = (wanted, stock, inCart) => {
    if (wanted > stock) {
        throw new AppError(400, stock === 0
            ? "This item is out of stock"
            : `Only ${stock} left in stock${inCart ? ` and you already have ${inCart} in your cart` : ""}`)
    }
    if (wanted > MAX_QUANTITY) throw new AppError(400, `You can order up to ${MAX_QUANTITY} of one item`)
}

async function addLine(user, productId, variantId, quantity, { clamp = false } = {}) {
    const { stock, price } = await findVariant(productId, variantId)
    const inCart = await quantityOf(user, productId, variantId)

    if (clamp) {
        quantity = Math.min(quantity, Math.min(stock, MAX_QUANTITY) - inCart)
        if (quantity <= 0) return
    }
    assertStock(inCart + quantity, stock, inCart)

    if (inCart > 0) {
        await cartModel.updateOne(lineOf(user, productId, variantId), { $inc: { "items.$.quantity": quantity } })
        return
    }
    await cartModel.updateOne(
        { user: user._id },
        { $push: { items: { product: productId, variant: variantId, quantity, price } } },
        { upsert: true }
    )
}

export const addToCart = async (req, res) => {
    const { productId, variantId } = req.params
    await addLine(req.user, productId, variantId, req.body.quantity ?? 1)
    await sendCart(req, res, "Added to cart")
}

export const getCart = (req, res) => sendCart(req, res, "Cart fetched successfully")

/** Prices a signed-out visitor's cart, which lives in their browser. */
export const previewCart = async (req, res) => {
    const lines = req.body.items.map(({ productId, variantId, quantity }) =>
        ({ product: productId, variant: variantId, quantity }))
    res.status(200).json({ success: true, cart: await buildCartView(lines) })
}

/** Moves a signed-out cart into the account after sign in. Skips anything no longer sold. */
export const mergeCart = async (req, res) => {
    for (const { productId, variantId, quantity } of req.body.items) {
        try {
            await addLine(req.user, productId, variantId, quantity, { clamp: true })
        } catch (error) {
            if (!(error instanceof AppError)) throw error
        }
    }
    await sendCart(req, res, "Cart merged")
}

export const incrementCartItemQuantity = async (req, res) => {
    const { productId, variantId } = req.params
    const inCart = await quantityOf(req.user, productId, variantId)
    if (inCart === 0) throw new AppError(404, "Item not found in cart")

    const { stock } = await findVariant(productId, variantId)
    assertStock(inCart + 1, stock, inCart)

    await cartModel.updateOne(lineOf(req.user, productId, variantId), { $inc: { "items.$.quantity": 1 } })
    await sendCart(req, res, "Quantity updated")
}

export const decrementCartItemQuantity = async (req, res) => {
    const { productId, variantId } = req.params

    const { matchedCount } = await cartModel.updateOne(
        { user: req.user._id, items: { $elemMatch: { product: productId, variant: variantId, quantity: { $gt: 1 } } } },
        { $inc: { "items.$.quantity": -1 } }
    )
    if (matchedCount === 0) throw new AppError(400, "Quantity cannot be less than 1")

    await sendCart(req, res, "Quantity updated")
}

export const removeFromCart = async (req, res) => {
    const { productId, variantId } = req.params
    await cartModel.updateOne({ user: req.user._id }, { $pull: { items: { product: productId, variant: variantId } } })
    await sendCart(req, res, "Item removed from cart")
}
