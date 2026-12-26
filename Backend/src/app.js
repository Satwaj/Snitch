import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { config } from './config/config.js'
import authRouter from './routes/auth.routes.js';
import accountRouter from './routes/account.routes.js';
import productRouter from './routes/product.routes.js';
import cartRouter from "./routes/cart.routes.js"
import orderRouter from "./routes/order.routes.js"
import couponRouter from "./routes/coupon.routes.js"
import sellerRouter from "./routes/seller.routes.js"
import { subscribe } from "./controllers/account.controller.js"
import { validateNewsletter } from "./validators/shop.validator.js"
import { apiLimiter, lookupLimiter } from "./middlewares/rate-limit.middleware.js"
import { errorHandler, notFound } from "./middlewares/error.middleware.js"
import { AppError } from "./utils/app-error.js"

const app = express();

// Render puts one proxy in front of the app; rate limits need the visitor's real address
app.set("trust proxy", 1)

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(compression());
if (config.NODE_ENV !== "test") app.use(morgan(config.NODE_ENV === "production" ? "combined" : "dev"));

app.use(cors({
    origin: (origin, callback) => {
        // Only named origins: this API trusts cookies, so "any *.vercel.app site" could act as our customers
        if (!origin || config.ALLOWED_ORIGINS.has(origin)) return callback(null, true);
        return callback(new AppError(403, "Not allowed by CORS"));
    },
    methods: [ "GET", "POST", "PUT", "PATCH", "DELETE" ],
    credentials: true,
    maxAge: 600
}))

app.use(express.json({
    limit: "100kb",
    // The webhook signature covers the exact bytes Razorpay sent
    verify: (req, _res, buffer) => {
        if (req.originalUrl === "/api/orders/webhook") req.rawBody = buffer
    }
}));
app.use(cookieParser());
app.use(passport.initialize());

passport.use(new GoogleStrategy({
    clientID: config.CLIENT_ID,
    clientSecret: config.CLIENT_SECRET,
    callbackURL: config.REDIRECT_URI
}, (_accessToken, _refreshToken, profile, done) => done(null, profile)))

//health route render
app.get("/health", (_req, res) => {
    res.status(200).json({
        status: "ok",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});

app.get("/", (_req, res) => {
    res.status(200).json({ message: "Server is running" });
});

app.use("/api", apiLimiter);
app.use("/api/auth", authRouter);
app.use("/api/account", accountRouter);
app.use("/api/products", productRouter);
app.use("/api/cart", cartRouter);
app.use("/api/orders", orderRouter);
app.use("/api/coupons", couponRouter);
app.use("/api/sellers", sellerRouter);
app.post("/api/newsletter", lookupLimiter, validateNewsletter, subscribe);

app.use(notFound)
app.use(errorHandler)

export default app
