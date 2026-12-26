import { body, param, query } from "express-validator"
import { validateRequest } from "./validate.js"
import { FULFILMENT_STEPS } from "../models/order.model.js"

export const validateId = (name) => [ param(name).isMongoId().withMessage("Invalid identifier"), validateRequest ]

const text = (field, label, max = 120) =>
    body(field).isString().trim().isLength({ min: 1, max }).withMessage(`${label} is required`)

export const validateAddress = [
    text("fullname", "Full name", 80),
    body("phone").isString().trim().matches(/^\+?[0-9]{10,15}$/).withMessage("Enter a phone number with 10 to 15 digits"),
    text("line1", "Address", 200),
    body("line2").optional({ values: "falsy" }).isString().trim().isLength({ max: 200 }),
    text("city", "City"),
    text("state", "State"),
    body("postalCode").isString().trim().matches(/^[A-Za-z0-9 -]{3,10}$/).withMessage("Enter a valid PIN code"),
    text("country", "Country", 60),
    body("isDefault").optional().isBoolean().toBoolean(true),
    validateRequest
]

export const validateCreateOrder = [
    body("addressId").isMongoId().withMessage("Choose a delivery address"),
    body("paymentMethod").isIn([ "razorpay", "cod" ]).withMessage("Choose a payment method"),
    body("couponCode").optional({ values: "falsy" }).isString().trim().toUpperCase(),
    validateRequest
]

// These must be strings: an object here ({"$ne": null}) would be read as a database operator
export const validateVerifyPayment = [
    body([ "razorpay_order_id", "razorpay_payment_id", "razorpay_signature" ])
        .isString().isLength({ min: 1, max: 200 }).withMessage("Payment details are incomplete"),
    validateRequest
]

export const validateTrackOrder = [
    query("orderNumber").isString().trim().isLength({ min: 4, max: 30 }).withMessage("Enter your order number"),
    query("email").isString().trim().isEmail().withMessage("Enter the email used for the order"),
    validateRequest
]

export const validateOrderStatus = [
    param("orderId").isMongoId().withMessage("Invalid identifier"),
    body("status").isIn(FULFILMENT_STEPS).withMessage("Unknown status"),
    body([ "carrier", "trackingNumber" ]).optional({ values: "falsy" }).isString().trim().isLength({ max: 80 }),
    validateRequest
]

export const validateReview = [
    param("productId").isMongoId().withMessage("Invalid identifier"),
    body("rating").isInt({ min: 1, max: 5 }).withMessage("Choose a rating from 1 to 5").toInt(),
    body("title").optional({ values: "falsy" }).isString().trim().isLength({ max: 120 }).withMessage("Title is too long"),
    body("comment").isString().trim().isLength({ min: 3, max: 2000 }).withMessage("Write at least a few words"),
    validateRequest
]

export const validateCouponCode = [
    body("code").isString().trim().isLength({ min: 1, max: 30 }).withMessage("Enter a coupon code").toUpperCase(),
    validateRequest
]

export const validateCoupon = [
    body("code").isString().trim().toUpperCase().matches(/^[A-Z0-9]{3,20}$/).withMessage("Use 3 to 20 letters and numbers"),
    body("type").isIn([ "percent", "flat" ]).withMessage("Choose percent or flat"),
    body("value").isFloat({ gt: 0 }).withMessage("Value must be more than 0").toFloat()
        .custom((value, { req }) => req.body.type !== "percent" || value <= 90).withMessage("Percentage cannot be more than 90"),
    body("minSubtotal").optional({ values: "falsy" }).isFloat({ min: 0 }).toFloat(),
    body("minSubtotal").custom((min, { req }) => req.body.type !== "flat" || Number(min) > Number(req.body.value))
        .withMessage("Minimum order must be higher than a flat discount"),
    body("maxDiscount").optional({ values: "falsy" }).isFloat({ gt: 0 }).toFloat(),
    body("usageLimit").optional({ values: "falsy" }).isInt({ min: 1 }).toInt(),
    body("expiresAt").optional({ values: "falsy" }).isISO8601().withMessage("Invalid expiry date").toDate(),
    validateRequest
]

export const validateSellerStatus = [
    body("status").isIn([ "approved", "blocked" ]).withMessage("Choose approved or blocked"),
    validateRequest
]

export const validateNewsletter = [
    body("email").isString().trim().isEmail().withMessage("Enter a valid email address").toLowerCase(),
    validateRequest
]
