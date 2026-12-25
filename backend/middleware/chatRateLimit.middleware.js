import ApiError from "../utils/ApiError.js";

import * as chatRateLimitService from "../services/chatRateLimit.service.js";

import { CHAT_CONFIG } from "../config/chat.js";

export const chatRateLimit = async (req,res,next) => {
    try {

        const allowed =
            await chatRateLimitService
                .checkChatRateLimit(
                    req.user._id.toString()
                );

        if (!allowed) {

            res.setHeader(

                "Retry-After",

                CHAT_CONFIG.RATE_WINDOW_SECONDS
            );

            return next(

                new ApiError(

                    429,

                    "Chat rate limit exceeded. Try again shortly."
                )
            );
        }

        next();

    } catch (error) {

        console.error(

            "Chat rate limiter failed:",

            error.message
        );

        next(

            new ApiError(

                503,

                "Chat service temporarily unavailable"
            )
        );
    }
};
