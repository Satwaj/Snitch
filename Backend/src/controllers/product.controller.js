import productModel from "../models/product.model.js"
import { isOnSale, onSale } from "../dao/product.dao.js"
import { uploadFile } from "../services/storage.service.js"
import { AppError } from "../utils/app-error.js"

/** Everything a product card and its quick add need, and nothing else. */
export const cardFields = "title category price compareAtAmount images rating variants._id variants.stock variants.attributes variants.price sold createdAt"

const SORTS = {
    newest: { createdAt: -1 },
    "price-asc": { "price.amount": 1 },
    "price-desc": { "price.amount": -1 },
    rating: { "rating.average": -1, "rating.count": -1 },
    popular: { sold: -1 }
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const uploadAll = async (files = []) => {
    const uploads = await Promise.all(files.map((file) => uploadFile({ buffer: file.buffer, fileName: file.originalname })))
    return uploads.map(({ url }) => ({ url }))
}

const parseJson = (value, fallback, label) => {
    if (!value) return fallback
    try {
        return JSON.parse(value)
    } catch {
        throw new AppError(400, `${label} are not valid`)
    }
}

/** Map keys cannot contain "." or start with "$" in MongoDB. */
const cleanAttributes = (attributes) => {
    if (typeof attributes !== "object" || attributes === null || Array.isArray(attributes)) {
        throw new AppError(400, "Attributes are not valid")
    }
    return Object.fromEntries(Object.entries(attributes)
        .map(([ key, value ]) => [ key.trim().replace(/^\$+|\./g, "").slice(0, 30), String(value).trim().slice(0, 60) ])
        .filter(([ key, value ]) => key && value))
}

const stockFrom = (value) => {
    const stock = Number(value)
    if (!Number.isInteger(stock) || stock < 0) throw new AppError(400, "Stock must be a whole number, 0 or more")
    return stock
}

const findOwnProduct = async (req) => {
    const filter = { _id: req.params.productId }
    if (req.user.role !== "admin") filter.seller = req.user._id

    const product = await productModel.findOne(filter)
    if (!product) throw new AppError(404, "Product not found")
    return product
}

const sendProduct = (res, product, message, status = 200) =>
    res.status(status).json({ success: true, message, product })

export async function createProduct(req, res) {
    const { title, description, priceAmount, priceCurrency = "INR", category, compareAtAmount } = req.body;

    if (!req.files?.length) throw new AppError(400, "Add at least one image")

    // Optional list of sizes with their stock: [{ "size": "M", "stock": 5 }]
    const sizes = parseJson(req.body.sizes, [], "Sizes")
    if (!Array.isArray(sizes) || sizes.length > 20) throw new AppError(400, "Sizes are not valid")

    const price = { amount: priceAmount, currency: priceCurrency }
    const options = sizes.length > 0
        ? sizes.map(({ size, stock }) => ({ attributes: cleanAttributes({ Size: size ?? "" }), stock: stockFrom(stock) }))
        : [ { attributes: {}, stock: stockFrom(req.body.stock ?? 10) } ]

    const images = await uploadAll(req.files)

    const product = await productModel.create({
        title,
        description,
        category: category || undefined,
        price,
        compareAtAmount: compareAtAmount || undefined,
        images,
        seller: req.user._id,
        variants: options.map((option) => ({ ...option, price }))
    })

    sendProduct(res, product, "Product created successfully", 201)
}

export async function updateProduct(req, res) {
    const product = await findOwnProduct(req)
    const { title, description, category, priceAmount, compareAtAmount } = req.body

    if (title) product.title = title
    if (description) product.description = description
    if (category !== undefined) product.category = category || undefined
    if (compareAtAmount !== undefined) product.compareAtAmount = compareAtAmount || undefined

    if (priceAmount && priceAmount !== product.price.amount) {
        // Variants hold a copy of the price. Move the ones that followed the old price, keep custom prices.
        for (const variant of product.variants) {
            if (variant.price?.amount === product.price.amount) variant.price.amount = priceAmount
        }
        product.price.amount = priceAmount
    }

    await product.save()
    sendProduct(res, product, "Product updated")
}

export async function deleteProduct(req, res) {
    const product = await findOwnProduct(req)
    await product.deleteOne()
    sendProduct(res, product, "Product deleted successfully")
}

export async function getSellerProducts(req, res) {
    const isAdmin = req.user.role === "admin"
    const products = await productModel
        .find(isAdmin ? {} : { seller: req.user._id })
        .sort({ createdAt: -1 })
        .limit(500)
        .populate(isAdmin ? { path: "seller", select: "fullname sellerStatus" } : [])
        .lean()
    res.status(200).json({ success: true, message: "Products fetched successfully", products })
}

export async function getAllProducts(req, res) {
    const { q, category, size, minPrice, maxPrice, sort = "newest", inStock } = req.query
    const page = Number(req.query.page) || 1
    const limit = Number(req.query.limit) || 24
    const filter = await onSale()

    if (q) {
        const pattern = new RegExp(escapeRegex(q), "i")
        filter.$or = [ { title: pattern }, { category: pattern }, { description: pattern } ]
    }
    if (category) filter.category = category
    if (minPrice || maxPrice) {
        filter[ "price.amount" ] = {
            ...(minPrice && { $gte: Number(minPrice) }),
            ...(maxPrice && { $lte: Number(maxPrice) })
        }
    }

    // Size and stock have to be true of the same variant: "M in stock", not "has M" and "something in stock"
    const variant = {}
    if (inStock === "true") variant.stock = { $gt: 0 }
    if (size) variant.$or = [ "Size", "size", "SIZE" ].map((key) => ({ [ `attributes.${key}` ]: new RegExp(`^${escapeRegex(size)}$`, "i") }))
    if (Object.keys(variant).length > 0) filter.variants = { $elemMatch: variant }

    const [ products, total ] = await Promise.all([
        // _id breaks ties so an item never repeats or goes missing between pages
        productModel.find(filter).select(cardFields).sort({ ...SORTS[ sort ], _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        productModel.countDocuments(filter)
    ])

    return res.status(200).json({
        message: "Products fetched successfully",
        success: true,
        products,
        total,
        page,
        pages: Math.ceil(total / limit)
    })
}

export async function getProductDetails(req, res) {
    const product = await productModel.findById(req.params.id).lean()
    const mayPreview = product && req.user && (req.user.role === "admin" || product.seller.equals(req.user._id))
    if (!product || !mayPreview && !await isOnSale(product._id)) throw new AppError(404, "Product not found")
    sendProduct(res, product, "Product details fetched successfully")
}

export async function addProductVariant(req, res) {
    const product = await findOwnProduct(req)

    const attributes = cleanAttributes(parseJson(req.body.attributes, {}, "Attributes"))
    if (Object.keys(attributes).length === 0) throw new AppError(400, "Add at least one attribute, such as Size")

    const stock = stockFrom(req.body.stock)
    const amount = Number(req.body.priceAmount)

    product.variants.push({
        images: await uploadAll(req.files),
        price: { amount: amount > 0 ? amount : product.price.amount, currency: product.price.currency },
        stock,
        attributes
    })

    await product.save()
    sendProduct(res, product, "Product variant added successfully")
}

export async function updateProductVariant(req, res) {
    const product = await findOwnProduct(req)
    const variant = product.variants.id(req.params.variantId)
    if (!variant) throw new AppError(404, "Variant not found")

    if (req.body.stock !== undefined) variant.stock = req.body.stock
    if (req.body.priceAmount) variant.price = { amount: req.body.priceAmount, currency: product.price.currency }

    await product.save()
    sendProduct(res, product, "Variant updated")
}

export async function deleteProductVariant(req, res) {
    const product = await findOwnProduct(req)
    const variant = product.variants.id(req.params.variantId)

    if (!variant) throw new AppError(404, "Variant not found")
    if (product.variants.length === 1) {
        throw new AppError(400, "A product needs at least one variant. Set its stock to 0 or delete the product.")
    }

    variant.deleteOne()
    await product.save()
    sendProduct(res, product, "Product variant deleted successfully")
}
