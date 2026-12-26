import { onSale } from "../dao/product.dao.js"
import productModel from "../models/product.model.js"
import subscriberModel from "../models/subscriber.model.js"
import userModel from "../models/user.model.js"
import { sendUser } from "./auth.controller.js"
import { cardFields } from "./product.controller.js"
import { AppError } from "../utils/app-error.js"

const MAX_ADDRESSES = 10

const addressFrom = ({ fullname, phone, line1, line2, city, state, postalCode, country }) =>
    ({ fullname, phone, line1, line2, city, state, postalCode, country })

const makeDefault = (user, address) => {
    for (const other of user.addresses) other.isDefault = other === address
}

export const addAddress = async (req, res) => {
    const { user } = req
    if (user.addresses.length >= MAX_ADDRESSES) throw new AppError(400, `You can save up to ${MAX_ADDRESSES} addresses`)

    const address = user.addresses.create(addressFrom(req.body))
    user.addresses.push(address)
    const saved = user.addresses.id(address._id)
    if (req.body.isDefault || user.addresses.length === 1) makeDefault(user, saved)

    await user.save()
    res.status(201).json({ success: true, addressId: address._id, addresses: user.addresses })
}

export const updateAddress = async (req, res) => {
    const { user } = req
    const address = user.addresses.id(req.params.addressId)
    if (!address) throw new AppError(404, "Address not found")

    address.set(addressFrom(req.body))
    if (req.body.isDefault) makeDefault(user, address)

    await user.save()
    sendUser(user, res, "Address updated")
}

export const deleteAddress = async (req, res) => {
    const { user } = req
    user.addresses.pull(req.params.addressId)
    if (user.addresses.length > 0 && !user.addresses.some((address) => address.isDefault)) {
        user.addresses[ 0 ].isDefault = true
    }

    await user.save()
    sendUser(user, res, "Address removed")
}

export const getWishlist = async (req, res) => {
    const products = await productModel.find({ $and: [ { _id: { $in: req.user.wishlist } }, await onSale() ] }).select(cardFields).lean()
    res.status(200).json({ success: true, products })
}

const setWishlist = (operator) => async (req, res) => {
    const user = await userModel.findByIdAndUpdate(
        req.user._id,
        { [ operator ]: { wishlist: req.params.productId } },
        { returnDocument: "after" }
    )
    res.status(200).json({ success: true, wishlist: user.wishlist })
}

export const addToWishlist = setWishlist("$addToSet")
export const removeFromWishlist = setWishlist("$pull")

export const subscribe = async (req, res) => {
    // The same answer either way, so this cannot be used to look up who is subscribed
    await subscriberModel.updateOne({ email: req.body.email }, {}, { upsert: true })
    res.status(200).json({ success: true, message: "Subscribed" })
}
