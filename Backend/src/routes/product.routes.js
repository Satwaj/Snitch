import express from "express";
import multer from "multer"
import { authenticateProductEditor, authenticateSeller, authenticateUser, identifyUser } from "../middlewares/auth.middleware.js"
import {
    createProduct, updateProduct, deleteProduct, getSellerProducts, getAllProducts, getProductDetails,
    addProductVariant, updateProductVariant, deleteProductVariant
} from "../controllers/product.controller.js";
import { getReviews, saveReview, deleteReview } from "../controllers/review.controller.js"
import { createProductValidator, listProductsValidator, updateProductValidator, updateVariantValidator } from "../validators/product.validator.js";
import { validateId, validateReview } from "../validators/shop.validator.js"
import { AppError } from "../utils/app-error.js"

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter: (_req, file, done) => {
        const isImage = [ "image/jpeg", "image/png", "image/webp", "image/avif" ].includes(file.mimetype)
        done(isImage ? null : new AppError(400, "Images must be JPG, PNG, WebP or AVIF"), isImage)
    }
})

/** /api/products */
const router = express.Router()

// Public
router.get("/", listProductsValidator, getAllProducts)
// The seller and admins can preview a product before it is on sale
router.get("/detail/:id", validateId("id"), identifyUser, getProductDetails)
router.get("/:productId/reviews", validateId("productId"), getReviews)

// Customers who bought the product
router.put("/:productId/reviews", authenticateUser, validateReview, saveReview)
router.delete("/:productId/reviews", authenticateUser, validateId("productId"), deleteReview)

// Sellers, limited to their own products. Admins can manage every product.
router.get("/seller", authenticateSeller, getSellerProducts)
router.post("/", authenticateProductEditor, upload.array('images', 7), createProductValidator, createProduct)
router.patch("/:productId", authenticateProductEditor, validateId("productId"), updateProductValidator, updateProduct)
router.post("/:productId/delete", authenticateProductEditor, validateId("productId"), deleteProduct)
router.post("/:productId/variants", authenticateProductEditor, validateId("productId"), upload.array('images', 7), addProductVariant)
router.patch("/:productId/variants/:variantId", authenticateProductEditor, validateId("productId"), validateId("variantId"), updateVariantValidator, updateProductVariant)
router.post("/:productId/variants/delete/:variantId", authenticateProductEditor, validateId("productId"), validateId("variantId"), deleteProductVariant)

export default router
