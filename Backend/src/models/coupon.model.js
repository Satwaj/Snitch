import mongoose from "mongoose"

const couponSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true },
    type: { type: String, enum: [ "percent", "flat" ], required: true },
    value: { type: Number, required: true },
    minSubtotal: { type: Number, default: 0 },
    maxDiscount: Number,
    usageLimit: Number,
    usedCount: { type: Number, default: 0 },
    expiresAt: Date,
    active: { type: Boolean, default: true }
}, { timestamps: true })

const couponModel = mongoose.model("coupon", couponSchema)

export default couponModel
