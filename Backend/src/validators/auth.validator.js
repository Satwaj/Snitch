import { body } from 'express-validator'
import { validateRequest } from './validate.js'

const contact = () => body("contact")
    .optional({ values: "falsy" })
    .isMobilePhone().withMessage("Invalid contact number")
    .isLength({ min: 10, max: 15 }).withMessage("Contact number must be between 10 and 15 digits")

const fullname = () => body("fullname")
    .isString().trim()
    .isLength({ min: 3, max: 80 }).withMessage("Full name must be between 3 and 80 characters")

export const validateRegisterUser = [
    body("email").isString().trim().isEmail().withMessage("Invalid email format"),
    contact(),
    body("password").isString().isLength({ min: 6, max: 72 }).withMessage("Password must be between 6 and 72 characters"),
    fullname(),
    // toBoolean matters: the string "false" is truthy and used to create sellers
    body("isSeller").optional().isBoolean().withMessage("isSeller must be a boolean value").toBoolean(true),
    validateRequest
]

export const validateLoginUser = [
    body("email").isString().trim().isEmail().withMessage("Invalid email format"),
    body("password").isString().notEmpty().withMessage("Password is required"),
    validateRequest
]

export const validateUpdateProfile = [ fullname(), contact(), validateRequest ]

export const validateChangePassword = [
    body("currentPassword").optional().isString(),
    body("newPassword").isString().isLength({ min: 6, max: 72 }).withMessage("New password must be between 6 and 72 characters"),
    validateRequest
]
