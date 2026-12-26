import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import * as matchController from "../controllers/match.controller.js";
import * as simulationController from "../controllers/simulation.controller.js";
import * as predictionController from "../controllers/prediction.controller.js";
import * as leaderboardController from "../controllers/leaderboard.controller.js";
import * as chatController from "../controllers/chat.controller.js";
import * as askController from "../controllers/ask.controller.js";
import * as authMiddleware from "../middleware/auth.middleware.js";
import * as validateMiddleware from "../middleware/validate.middleware.js";
import * as chatRateLimitMiddleware from "../middleware/chatRateLimit.middleware.js";
import * as predictionValidator from "../validators/prediction.validator.js";
import * as chatValidator from "../validators/chat.validator.js";
import * as askValidator from "../validators/ask.validator.js";

const router = Router();

const askLimiter = rateLimit({

    windowMs: 60000,

    limit: 10,

    standardHeaders: true,

    legacyHeaders: false,

    message: {

        message: "Too many questions. Try again shortly."
    }
});

// Match APIs

router.get(

    "/",

    matchController.getMatches
);

router.get(

    "/:id/balls",

    matchController.getBalls
);

router.get(

    "/:id",

    matchController.getMatch
);

// Admin simulation

router.post(

    "/:id/simulate",

    authMiddleware.authenticate,

    authMiddleware.authorize("admin"),

    simulationController.simulate
);

// Predictions

router.post(

    "/:id/predictions",

    authMiddleware.authenticate,

    authMiddleware.authorize("fan"),

    validateMiddleware.validate(

        predictionValidator.predictionSchema
    ),

    predictionController.submitPrediction
);

router.get(

    "/:id/predictions/me",

    authMiddleware.authenticate,

    authMiddleware.authorize("fan"),

    predictionController.getMyPredictions
);

// Leaderboard

router.get(

    "/:id/leaderboard",

    leaderboardController.getLeaderboard
);

// Live chat

router.post(

    "/:id/chat",

    authMiddleware.authenticate,

    authMiddleware.authorize("fan"),

    validateMiddleware.validate(

        chatValidator.chatSchema
    ),

    chatRateLimitMiddleware.chatRateLimit,

    chatController.sendMessage
);

router.get(

    "/:id/chat",

    chatController.getChatHistory
);

// Ask the Match

router.post(

    "/:id/ask",

    askLimiter,

    validateMiddleware.validate(

        askValidator.askSchema
    ),

    askController.ask
);

export default router;
