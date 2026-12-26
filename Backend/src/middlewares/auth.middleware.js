import jwt from 'jsonwebtoken';
import { config } from '../config/config.js';
import userModel from "../models/user.model.js"

const unauthorized = (res) => res.status(401).json({ success: false, message: "Please sign in to continue" })

const userFrom = async (req) => {
    try {
        const { id } = jwt.verify(req.cookies.token, config.JWT_SECRET)
        return await userModel.findById(id)
    } catch (error) {
        // A missing, expired or forged token means "not signed in"; a database failure does not
        if (error instanceof jwt.JsonWebTokenError) return null
        throw error
    }
}

export const authenticateUser = async (req, res, next) => {
    req.user = await userFrom(req)
    if (!req.user) return unauthorized(res)
    next()
}

/** For public pages that show a little more to some people. req.user may be null. */
export const identifyUser = async (req, _res, next) => {
    req.user = await userFrom(req)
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

/** Blocked sellers can still ship orders customers already paid for, but not touch products. */
export const authenticateProductEditor = [ ...authenticateSeller, (req, res, next) => {
    if (req.user.sellerStatus === "blocked") {
        return res.status(403).json({ success: false, message: "Your seller account is blocked" })
    }
    next()
} ]
