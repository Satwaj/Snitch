import productModel from "../models/product.model.js"
import userModel from "../models/user.model.js"
import { AppError } from "../utils/app-error.js"

const ORDER = [ "pending", "approved", "blocked" ]

export const listSellers = async (_req, res) => {
    const [ sellers, counts ] = await Promise.all([
        userModel.find({ role: "seller" }).select("fullname email contact sellerStatus").lean(),
        productModel.aggregate([ { $group: { _id: "$seller", count: { $sum: 1 } } } ])
    ])
    const productCount = new Map(counts.map(({ _id, count }) => [ _id.toString(), count ]))

    res.status(200).json({
        success: true,
        sellers: sellers
            .map((seller) => ({
                ...seller,
                sellerStatus: seller.sellerStatus || "approved",
                products: productCount.get(seller._id.toString()) || 0
            }))
            // Whoever is waiting for a decision comes first
            .sort((a, b) => ORDER.indexOf(a.sellerStatus) - ORDER.indexOf(b.sellerStatus) || a.fullname.localeCompare(b.fullname))
    })
}

export const setSellerStatus = async (req, res) => {
    const { matchedCount } = await userModel.updateOne(
        { _id: req.params.sellerId, role: "seller" },
        { sellerStatus: req.body.status }
    )
    if (matchedCount === 0) throw new AppError(404, "Seller not found")
    res.status(200).json({ success: true, message: "Seller updated" })
}
