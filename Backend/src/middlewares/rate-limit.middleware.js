import rateLimit from "express-rate-limit"
import { config } from "../config/config.js"

const limiter = (windowMinutes, limit) => rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => config.NODE_ENV === "test",
    message: { success: false, message: "Too many attempts. Please wait a few minutes and try again." }
})

export const apiLimiter = limiter(1, 300)
export const authLimiter = limiter(15, 20)
export const lookupLimiter = limiter(15, 40)
