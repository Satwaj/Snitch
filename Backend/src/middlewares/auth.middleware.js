import jwt from 'jsonwebtoken';
import { config } from '../config/config.js';
import userModel from "../models/user.model.js"

const unauthorized = (res) => res.status(401).json({ success: false, message: "Please sign in to continue" })

export const authenticateUser = async (req, res, next) => {
    const token = req.cookies.token

    if (!token) return unauthorized(res)

    let decoded
    try {
        decoded = jwt.verify(token, config.JWT_SECRET)
    } catch {
        return unauthorized(res)
    }

    const user = await userModel.findById(decoded.id)
    if (!user) return unauthorized(res)

    req.user = user
    next()
}

export const authorize = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: "You do not have access to this" })
    }
    next()
}

export const authenticateSeller = [ authenticateUser, authorize("seller", "admin") ]
export const authenticateAdmin = [ authenticateUser, authorize("admin") ]
