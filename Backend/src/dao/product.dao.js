import productModel from "../models/product.model.js"
import userModel from "../models/user.model.js"

/** Filter for products customers may see: none from sellers who are waiting for approval or blocked. */
export const onSale = async () => ({
    seller: { $nin: await userModel.distinct("_id", { role: "seller", sellerStatus: { $in: [ "pending", "blocked" ] } }) }
})

export const isOnSale = async (productId) =>
    Boolean(await productModel.exists({ $and: [ { _id: productId }, await onSale() ] }))
