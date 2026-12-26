import { body, query } from "express-validator"
import { validateRequest } from "./validate.js"
import { CATEGORIES } from "../models/product.model.js"

const price = (field, label) => body(field).isFloat({ gt: 0, max: 10_000_000 }).withMessage(`${label} must be more than 0`).toFloat()

export const createProductValidator = [
    body("title").isString().trim().isLength({ min: 1, max: 140 }).withMessage("Title is required"),
    body("description").isString().trim().isLength({ min: 1, max: 5000 }).withMessage("Description is required"),
    price("priceAmount", "Price"),
    body("priceCurrency").optional().isIn([ "USD", "EUR", "GBP", "JPY", "INR" ]).withMessage("Unsupported currency"),
    body("category").optional({ values: "falsy" }).isIn(CATEGORIES).withMessage("Unknown category"),
    price("compareAtAmount", "Original price").optional({ values: "falsy" }),
    validateRequest
]

export const updateProductValidator = [
    body("title").optional().isString().trim().isLength({ min: 1, max: 140 }).withMessage("Title is required"),
    body("description").optional().isString().trim().isLength({ min: 1, max: 5000 }).withMessage("Description is required"),
    price("priceAmount", "Price").optional(),
    body("category").optional({ values: "falsy" }).isIn(CATEGORIES).withMessage("Unknown category"),
    price("compareAtAmount", "Original price").optional({ values: "falsy" }),
    validateRequest
]

export const updateVariantValidator = [
    body("stock").optional().isInt({ min: 0, max: 100_000 }).withMessage("Stock must be 0 or more").toInt(),
    price("priceAmount", "Price").optional({ values: "falsy" }),
    validateRequest
]

export const listProductsValidator = [
    query("q").optional().isString().trim().isLength({ max: 100 }),
    query("category").optional().isString(),
    query("size").optional().isString().isLength({ max: 20 }),
    query("sort").optional().isIn([ "newest", "price-asc", "price-desc", "rating", "popular" ]).withMessage("Unknown sort order"),
    query([ "minPrice", "maxPrice" ]).optional().isFloat({ min: 0 }).withMessage("Price must be a number"),
    query("page").optional().isInt({ min: 1, max: 1000 }).withMessage("Invalid page"),
    query("limit").optional().isInt({ min: 1, max: 60 }).withMessage("Limit must be between 1 and 60"),
    validateRequest
]
