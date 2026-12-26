import dotenv from "dotenv"

dotenv.config()

const normalizeUrlEnv = (value) => {
    const normalizedValue = value.trim()
    const start = Math.max(normalizedValue.lastIndexOf("https://"), normalizedValue.lastIndexOf("http://"))
    return start === -1 ? normalizedValue : normalizedValue.slice(start).trim()
}

const required = [
    "MONGO_URI",
    "JWT_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GOOGLE_REDIRECT_URI",
    "IMAGEKIT_PRIVATE_KEY",
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET"
]

for (const name of required) {
    if (!process.env[name]) {
        throw new Error(`${name} is not defined in the environment variables`)
    }
}

const CLIENT_URL = normalizeUrlEnv(process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "")

const nonNegativeNumber = (value, fallback) => {
    const number = Number(value)
    return value !== undefined && value !== "" && number >= 0 ? number : fallback
}

export const config = {
    MONGO_URI: process.env.MONGO_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    REDIRECT_URI: normalizeUrlEnv(process.env.GOOGLE_REDIRECT_URI),
    NODE_ENV: process.env.NODE_ENV || "development",
    PORT: process.env.PORT || 8000,
    IMAGEKIT_PRIVATE_KEY: process.env.IMAGEKIT_PRIVATE_KEY,
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    // Optional: enables POST /api/orders/webhook
    RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET || "",

    CLIENT_URL,
    // Comma separated list of extra origins (e.g. a Vercel preview URL)
    ALLOWED_ORIGINS: new Set([
        CLIENT_URL,
        "http://localhost:5173",
        "https://snitch-nine.vercel.app",
        ...(process.env.ALLOWED_ORIGINS || "").split(",").map((origin) => origin.trim().replace(/\/+$/, "")).filter(Boolean)
    ]),

    // INR orders below FREE_SHIPPING_ABOVE pay SHIPPING_FEE. The fee defaults to 0 (always free).
    SHIPPING_FEE: nonNegativeNumber(process.env.SHIPPING_FEE, 0),
    FREE_SHIPPING_ABOVE: nonNegativeNumber(process.env.FREE_SHIPPING_ABOVE, 15000)
}
