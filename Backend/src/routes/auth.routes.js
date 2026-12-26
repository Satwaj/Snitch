import { Router } from 'express';
import passport from "passport";
import { config } from "../config/config.js"
import { validateRegisterUser, validateLoginUser, validateUpdateProfile, validateChangePassword } from '../validators/auth.validator.js';
import { register, login, googleCallback, getMe, logout, updateMe, changePassword } from '../controllers/auth.controller.js'
import { authenticateUser } from '../middlewares/auth.middleware.js';
import { authLimiter } from '../middlewares/rate-limit.middleware.js';

const router = Router();

router.post('/register', authLimiter, validateRegisterUser, register);
router.post('/login', authLimiter, validateLoginUser, login)
router.post("/logout", logout)

router.get("/me", authenticateUser, getMe)
router.patch("/me", authenticateUser, validateUpdateProfile, updateMe)
router.post("/change-password", authLimiter, authenticateUser, validateChangePassword, changePassword)

// /api/auth/google
router.get("/google", passport.authenticate("google", { scope: [ "profile", "email" ], session: false }))

router.get("/google/callback",
    passport.authenticate("google", {
        session: false,
        failureRedirect: `${config.CLIENT_URL}/login?error=google`
    }),
    googleCallback,
)

export default router;
