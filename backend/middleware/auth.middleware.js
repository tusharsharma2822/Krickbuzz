import mongoose from "mongoose";

import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import { verifyToken } from "../utils/jwt.js";

export const authenticate = async (req, res, next) => {

    try {

        const authorization = req.headers.authorization;

        const match = authorization?.match(
            /^Bearer\s+(\S+)$/i
        );

        if (!match) {

            throw new ApiError(
                401,
                "Authentication token required"
            );
        }

        const token = match[1];

        const decoded = verifyToken(token);

        if (!mongoose.isValidObjectId(decoded.sub)) {

            throw new ApiError(
                401,
                "Invalid authentication token"
            );
        }

        const user = await User.findById(decoded.sub);

        if (!user) {

            throw new ApiError(
                401,
                "User no longer exists"
            );
        }

        req.user = user;

        next();

    } catch (error) {

        next(error);
    }
};

export const authorize = (...roles) => {

    return (req, res, next) => {

        if (!req.user) {

            return next(
                new ApiError(
                    401,
                    "Authentication required"
                )
            );
        }

        if (!roles.includes(req.user.role)) {

            return next(
                new ApiError(
                    403,
                    "Access denied"
                )
            );
        }

        next();
    };
};