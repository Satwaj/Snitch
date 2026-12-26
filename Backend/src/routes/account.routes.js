import express from "express"
import { authenticateUser } from "../middlewares/auth.middleware.js"
import { validateAddress, validateId } from "../validators/shop.validator.js"
import {
    addAddress, updateAddress, deleteAddress, getWishlist, addToWishlist, removeFromWishlist
} from "../controllers/account.controller.js"

/** /api/account - everything here belongs to the signed-in user */
const router = express.Router()

router.use(authenticateUser)

router.post("/addresses", validateAddress, addAddress)
router.put("/addresses/:addressId", validateId("addressId"), validateAddress, updateAddress)
router.delete("/addresses/:addressId", validateId("addressId"), deleteAddress)

router.get("/wishlist", getWishlist)
router.put("/wishlist/:productId", validateId("productId"), addToWishlist)
router.delete("/wishlist/:productId", validateId("productId"), removeFromWishlist)

export default router
