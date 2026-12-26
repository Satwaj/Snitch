import userModel from '../models/user.model.js'
import jwt from 'jsonwebtoken'
import { config } from '../config/config.js'
import { AppError } from '../utils/app-error.js'

const SESSION_DAYS = 7

const cookieOptions = {
    httpOnly: true,
    sameSite: config.NODE_ENV === "production" ? "none" : "lax",
    secure: config.NODE_ENV === "production",
}

const publicUser = (user) => ({
    id: user._id,
    email: user.email,
    contact: user.contact,
    fullname: user.fullname,
    role: user.role,
    sellerStatus: user.role === "seller" ? user.sellerStatus || "approved" : undefined,
    addresses: user.addresses,
    wishlist: user.wishlist
})

function setSession(user, res) {
    const token = jwt.sign({ id: user._id }, config.JWT_SECRET, { expiresIn: `${SESSION_DAYS}d` })
    res.cookie("token", token, { ...cookieOptions, maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 })
}

export const sendUser = (user, res, message) => {
    res.status(200).json({ success: true, message, user: publicUser(user) })
}

// Accounts created before emails were lowercased may be stored with capitals
const byEmail = (email) => ({ email: { $in: [ email, email.toLowerCase() ] } })

export const register = async (req, res) => {
    const { email, contact, password, fullname, isSeller } = req.body;

    const existingUser = await userModel.exists({
        // Without the check, a missing contact matched every account that has none
        $or: [ byEmail(email), ...(contact ? [ { contact } ] : []) ]
    })
    if (existingUser) throw new AppError(400, "User with this email or contact already exists")

    const user = await userModel.create({
        email: email.toLowerCase(),
        contact: contact || undefined,
        password,
        fullname,
        // An admin has to approve new sellers before their products appear in the shop
        ...(isSeller === true && { role: "seller", sellerStatus: "pending" })
    })

    setSession(user, res)
    sendUser(user, res, "User registered successfully")
}

export const login = async (req, res) => {
    const { email, password } = req.body;

    const user = await userModel.findOne(byEmail(email)).select("+password")
    if (!user || !await user.comparePassword(password)) throw new AppError(400, "Incorrect email or password")

    setSession(user, res)
    sendUser(user, res, "User logged in successfully")
}

export const googleCallback = async (req, res) => {
    const { id, displayName, emails } = req.user
    const email = emails[ 0 ].value

    let user = await userModel.findOne(byEmail(email))

    if (!user) {
        user = await userModel.create({ email: email.toLowerCase(), googleId: id, fullname: displayName || email })
    }

    setSession(user, res)
    res.redirect(config.CLIENT_URL)
}

export const getMe = async (req, res) => sendUser(req.user, res, "User fetched successfully")

export const updateMe = async (req, res) => {
    const { fullname, contact } = req.body

    if (contact && await userModel.exists({ contact, _id: { $ne: req.user._id } })) {
        throw new AppError(400, "That contact number is used by another account")
    }

    req.user.fullname = fullname
    req.user.contact = contact || undefined
    await req.user.save()
    sendUser(req.user, res, "Profile updated")
}

export const changePassword = async (req, res) => {
    const user = await userModel.findById(req.user._id).select("+password")

    // Google accounts have no password yet and may set their first one here
    if (user.password && !await user.comparePassword(req.body.currentPassword || "")) {
        throw new AppError(400, "Your current password is incorrect")
    }

    user.password = req.body.newPassword
    await user.save()
    res.status(200).json({ success: true, message: "Password changed" })
}

export const logout = async (_req, res) => {
    res.clearCookie("token", cookieOptions)
    res.status(200).json({ success: true, message: "User logged out successfully" })
}
