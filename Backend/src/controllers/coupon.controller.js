import couponModel from "../models/coupon.model.js"
import { getCartDetails } from "../dao/cart.dao.js"
import { priceOrder } from "../services/pricing.service.js"
import { AppError } from "../utils/app-error.js"

/** What the current cart would cost with this code. Checked again when the order is placed. */
export const previewCoupon = async (req, res) => {
    const { subtotal, currency } = await getCartDetails(req.user._id)
    const pricing = await priceOrder({ subtotal, currency, couponCode: req.body.code, userId: req.user._id })
    res.status(200).json({ success: true, code: req.body.code, ...pricing })
}

export const listCoupons = async (_req, res) => {
    res.status(200).json({ success: true, coupons: await couponModel.find().sort({ createdAt: -1 }).lean() })
}

export const createCoupon = async (req, res) => {
    const { code, type, value, minSubtotal, maxDiscount, usageLimit, expiresAt } = req.body
    if (await couponModel.exists({ code })) throw new AppError(409, "A coupon with this code already exists")

    const coupon = await couponModel.create({
        code, type, value,
        minSubtotal: minSubtotal || 0,
        maxDiscount: maxDiscount || undefined,
        usageLimit: usageLimit || undefined,
        expiresAt: expiresAt || undefined
    })
    res.status(201).json({ success: true, coupon })
}

export const setCouponActive = async (req, res) => {
    const coupon = await couponModel.findByIdAndUpdate(
        req.params.couponId, { active: req.body.active === true }, { returnDocument: "after" }
    )
    if (!coupon) throw new AppError(404, "Coupon not found")
    res.status(200).json({ success: true, coupon })
}
