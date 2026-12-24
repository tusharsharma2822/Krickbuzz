import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import * as authController from "../controllers/auth.controller.js";
import * as authValidator from "../validators/auth.validator.js";
import * as validateMiddleware from "../middleware/validate.middleware.js";
import * as authMiddleware from "../middleware/auth.middleware.js";

const router = Router();

const authLimiter = rateLimit({
    
    windowMs: 15 * 60 * 1000,
    
    limit: 30,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
        message: "Too many authentication requests. Try again later..."
    }
});

router.post(
    "/register",
    authLimiter,
    validateMiddleware.validate(authValidator.signupSchema),
    authController.register
)

router.post(
    "/login",
    authLimiter,
    validateMiddleware.validate(authValidator.loginSchema),
    authController.login
);

router.get(
    "/me",
    authMiddleware.authenticate,
    authController.getMe
)

export default router;