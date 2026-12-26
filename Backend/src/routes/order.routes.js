import express from "express"
import { authenticateUser, authenticateSeller } from "../middlewares/auth.middleware.js"
import { lookupLimiter } from "../middlewares/rate-limit.middleware.js"
import {
    validateCreateOrder, validateId, validateOrderStatus, validateTrackOrder, validateVerifyPayment
} from "../validators/shop.validator.js"
import {
    createOrder, verifyPayment, razorpayWebhook, getMyOrders, getMyOrder, cancelMyOrder,
    trackOrder, getSalesOrders, getSalesSummary, updateOrderStatus
} from "../controllers/order.controller.js"

/** /api/orders */
const router = express.Router()

// Called by Razorpay, checked by signature
router.post("/webhook", razorpayWebhook)

// Public, needs the order number and the matching email
router.get("/track", lookupLimiter, validateTrackOrder, trackOrder)

// Sellers (their own items) and admins (everything)
router.get("/sales", authenticateSeller, getSalesOrders)
router.get("/sales/summary", authenticateSeller, getSalesSummary)
router.patch("/:orderId/status", authenticateSeller, validateOrderStatus, updateOrderStatus)

// Customers
router.post("/", authenticateUser, validateCreateOrder, createOrder)
router.post("/verify", authenticateUser, validateVerifyPayment, verifyPayment)
router.get("/", authenticateUser, getMyOrders)
router.get("/:orderId", authenticateUser, validateId("orderId"), getMyOrder)
router.post("/:orderId/cancel", authenticateUser, validateId("orderId"), cancelMyOrder)

export default router
