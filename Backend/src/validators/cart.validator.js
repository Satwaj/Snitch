import { param, body } from "express-validator"
import { validateRequest } from "./validate.js"

export const MAX_QUANTITY = 20

const ids = [
    param("productId").isMongoId().withMessage("Invalid product ID"),
    param("variantId").isMongoId().withMessage("Invalid variant ID")
]

export const validateCartItem = [ ...ids, validateRequest ]

export const validateAddToCart = [
    ...ids,
    // toInt matters: a string quantity used to be concatenated ("1" + "1" = "11")
    body("quantity").optional().isInt({ min: 1, max: MAX_QUANTITY }).withMessage(`Quantity must be between 1 and ${MAX_QUANTITY}`).toInt(),
    validateRequest
]

export const validateCartLines = [
    body("items").isArray({ max: 50 }).withMessage("items must be a list of up to 50 products"),
    body("items.*.productId").isMongoId().withMessage("Invalid product ID"),
    body("items.*.variantId").isMongoId().withMessage("Invalid variant ID"),
    body("items.*.quantity").isInt({ min: 1, max: MAX_QUANTITY }).withMessage("Invalid quantity").toInt(),
    validateRequest
]
