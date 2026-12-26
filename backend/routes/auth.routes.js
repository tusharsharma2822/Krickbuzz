
import { Router } from "express";

import { rateLimit } from "express-rate-limit";

import * as authController
    from "../controllers/auth.controller.js";

import * as authValidator
    from "../validators/auth.validator.js";

import * as validateMiddleware
    from "../middleware/validate.middleware.js";

import * as authMiddleware
    from "../middleware/auth.middleware.js";

const router = Router();

const authLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 30,

    standardHeaders: true,

    legacyHeaders: false,

    message: {

        message: "Too many authentication requests"
    }
});

// Register and Signup

router.post(

    ["/register", "/signup"],

    authLimiter,

    validateMiddleware.validate(
        authValidator.signupSchema
    ),

    authController.register
);

// Login

router.post(

    "/login",

    authLimiter,

    validateMiddleware.validate(
        authValidator.loginSchema
    ),

    authController.login
);

// Current User

router.get(

    "/me",

    authMiddleware.authenticate,

    authController.getMe
);

export default router;