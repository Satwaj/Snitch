import express from "express";
import { authenticateUser } from "../middlewares/auth.middleware.js"
import { validateAddToCart, validateCartItem, validateCartLines } from "../validators/cart.validator.js";
import {
    addToCart, getCart, previewCart, mergeCart, incrementCartItemQuantity, decrementCartItemQuantity, removeFromCart
} from "../controllers/cart.controller.js";

/** /api/cart - every route returns the updated cart */
const router = express.Router()

// Public: prices the cart of a visitor who has not signed in
router.post("/preview", validateCartLines, previewCart)

router.use(authenticateUser)

router.get("/", getCart)
router.post("/merge", validateCartLines, mergeCart)
router.post("/add/:productId/:variantId", validateAddToCart, addToCart)
router.patch("/quantity/increment/:productId/:variantId", validateCartItem, incrementCartItemQuantity)
router.patch("/quantity/decrement/:productId/:variantId", validateCartItem, decrementCartItemQuantity)
router.delete("/remove/:productId/:variantId", validateCartItem, removeFromCart)

export default router;
