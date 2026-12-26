import mongoose from "mongoose"
import orderModel from "../models/order.model.js"
import productModel from "../models/product.model.js"
import reviewModel from "../models/review.model.js"
import { AppError } from "../utils/app-error.js"

const hasBought = (userId, productId) => orderModel.exists({
    user: userId,
    "items.product": productId,
    status: { $nin: [ "pending", "cancelled" ] }
})

async function refreshRating(productId) {
    const [ stats ] = await reviewModel.aggregate([
        { $match: { product: new mongoose.Types.ObjectId(productId) } },
        { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } }
    ])
    await productModel.updateOne({ _id: productId }, {
        rating: { average: Math.round((stats?.average || 0) * 10) / 10, count: stats?.count || 0 }
    })
}

export const getReviews = async (req, res) => {
    const reviews = await reviewModel.find({ product: req.params.productId }).sort({ createdAt: -1 }).limit(50).lean()
    res.status(200).json({ success: true, reviews })
}

export const saveReview = async (req, res) => {
    const { productId } = req.params
    const { rating, title, comment } = req.body

    if (!await hasBought(req.user._id, productId)) {
        throw new AppError(403, "Only customers who bought this product can review it")
    }

    // One review per customer: writing again replaces the earlier one
    await reviewModel.updateOne(
        { product: productId, user: req.user._id },
        { rating, title, comment, name: req.user.fullname },
        { upsert: true, runValidators: true }
    )
    await refreshRating(productId)
    res.status(200).json({ success: true, message: "Review saved" })
}

export const deleteReview = async (req, res) => {
    const { productId } = req.params
    await reviewModel.deleteOne({ product: productId, user: req.user._id })
    await refreshRating(productId)
    res.status(200).json({ success: true, message: "Review deleted" })
}
