import express from "express"
import { authenticateAdmin } from "../middlewares/auth.middleware.js"
import { validateId, validateSellerStatus } from "../validators/shop.validator.js"
import { listSellers, setSellerStatus } from "../controllers/seller.controller.js"

/** /api/sellers - admins only */
const router = express.Router()

router.use(authenticateAdmin)

router.get("/", listSellers)
router.patch("/:sellerId", validateId("sellerId"), validateSellerStatus, setSellerStatus)

export default router
