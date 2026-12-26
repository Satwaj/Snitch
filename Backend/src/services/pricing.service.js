import couponModel from "../models/coupon.model.js"
import orderModel from "../models/order.model.js"
import { config } from "../config/config.js"
import { AppError } from "../utils/app-error.js"
import { roundMoney } from "../utils/money.js"

export const shippingFor = (subtotal, currency) => {
    if (subtotal === 0 || currency !== "INR") return 0
    return subtotal >= config.FREE_SHIPPING_ABOVE ? 0 : config.SHIPPING_FEE
}

/** Returns the discount for this subtotal, or throws an AppError saying why the code does not apply. */
export async function couponDiscount({ code, subtotal, currency, userId }) {
    const coupon = await couponModel.findOne({ code, active: true })

    if (!coupon) throw new AppError(400, "This coupon code is not valid")
    if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new AppError(400, "This coupon has expired")
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw new AppError(400, "This coupon has been fully used")
    // Coupon amounts are defined in INR
    if (currency !== "INR") throw new AppError(400, "Coupons only apply to INR orders")
    if (subtotal < coupon.minSubtotal) {
        throw new AppError(400, `This coupon needs a minimum order of INR ${coupon.minSubtotal.toLocaleString("en-IN")}`)
    }

    const alreadyUsed = await orderModel.exists({
        user: userId,
        couponCode: code,
        status: { $nin: [ "pending", "cancelled" ] }
    })
    if (alreadyUsed) throw new AppError(400, "You have already used this coupon")

    const raw = coupon.type === "percent" ? subtotal * coupon.value / 100 : coupon.value
    return roundMoney(Math.min(raw, coupon.maxDiscount || Infinity))
}

export async function priceOrder({ subtotal, currency, couponCode, userId }) {
    const discount = couponCode ? await couponDiscount({ code: couponCode, subtotal, currency, userId }) : 0
    const shipping = shippingFor(subtotal, currency)

    return { subtotal, discount, shipping, total: roundMoney(subtotal - discount + shipping) }
}
