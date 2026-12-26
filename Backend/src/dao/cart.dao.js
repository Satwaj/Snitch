import cartModel from "../models/cart.model.js"
import productModel from "../models/product.model.js"
import { config } from "../config/config.js"
import { onSale } from "./product.dao.js"
import { shippingFor } from "../services/pricing.service.js"
import { roundMoney } from "../utils/money.js"

/**
 * Turns stored lines ({ product, variant, quantity }) into the cart the client sees,
 * always with current prices and stock. Lines whose product no longer exists are left out.
 */
export async function buildCartView(lines) {
    const products = await productModel
        .find({ $and: [ { _id: { $in: lines.map((line) => line.product) } }, await onSale() ] })
        .select("title category images variants price compareAtAmount seller")
        .lean()
    const byId = new Map(products.map((product) => [ product._id.toString(), product ]))

    const items = lines.flatMap((line) => {
        const product = byId.get(line.product.toString())
        const variant = product?.variants.find((option) => option._id.toString() === line.variant?.toString())
        if (!variant) return []

        const price = variant.price?.amount ? variant.price : product.price
        const compareAt = product.compareAtAmount > price.amount ? product.compareAtAmount : null
        // Carts saved by older versions stored the product's price even when the variant had its own.
        // That is not a price change, so it must not be announced as one.
        const isStalePrice = line.price && ![ price.amount, product.price.amount ].includes(line.price.amount)

        return [ {
            product: { _id: product._id, title: product.title, category: product.category, seller: product.seller },
            variant: { _id: variant._id, attributes: variant.attributes || {}, stock: variant.stock },
            image: (variant.images?.[ 0 ] || product.images?.[ 0 ])?.url || null,
            quantity: line.quantity,
            price,
            compareAtAmount: compareAt,
            previousAmount: isStalePrice ? line.price.amount : null,
            lineTotal: roundMoney(price.amount * line.quantity),
            isAvailable: variant.stock >= line.quantity
        } ]
    })

    const currency = items[ 0 ]?.price.currency || "INR"
    const subtotal = roundMoney(items.reduce((sum, item) => sum + item.lineTotal, 0))
    const shipping = shippingFor(subtotal, currency)
    const savings = roundMoney(items.reduce(
        (sum, item) => sum + (item.compareAtAmount ? (item.compareAtAmount - item.price.amount) * item.quantity : 0), 0))

    return {
        items,
        currency,
        count: items.reduce((sum, item) => sum + item.quantity, 0),
        subtotal,
        savings,
        shipping,
        total: roundMoney(subtotal + shipping),
        // Null when shipping is always free, so the client has nothing to advertise
        freeShippingAbove: config.SHIPPING_FEE > 0 && currency === "INR" ? config.FREE_SHIPPING_ABOVE : null
    }
}

export async function getCartDetails(userId) {
    const cart = await cartModel.findOne({ user: userId }).lean()
    return buildCartView(cart?.items ?? [])
}
