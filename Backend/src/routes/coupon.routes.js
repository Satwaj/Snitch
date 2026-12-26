import express from "express"
import { authenticateAdmin, authenticateUser } from "../middlewares/auth.middleware.js"
import { lookupLimiter } from "../middlewares/rate-limit.middleware.js"
import { validateCoupon, validateCouponCode, validateId } from "../validators/shop.validator.js"
import { previewCoupon, listCoupons, createCoupon, setCouponActive } from "../controllers/coupon.controller.js"

/** /api/coupons */
const router = express.Router()

router.post("/preview", lookupLimiter, authenticateUser, validateCouponCode, previewCoupon)

router.get("/", authenticateAdmin, listCoupons)
router.post("/", authenticateAdmin, validateCoupon, createCoupon)
router.patch("/:couponId", authenticateAdmin, validateId("couponId"), setCouponActive)

export default router
