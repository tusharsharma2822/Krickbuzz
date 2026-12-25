import { Router } from "express";

import * as matchController from "../controllers/match.controller.js";
import * as simulationController from "../controllers/simulation.controller.js";
import * as predictionController from "../controllers/prediction.controller.js";
import * as leaderboardController from "../controllers/leaderboard.controller.js";
import * as authMiddleware from "../middleware/auth.middleware.js";
import * as validateMiddleware from "../middleware/validate.middleware.js";
import * as predictionValidator from "../validators/prediction.validator.js";

const router = Router();

router.get(
    "/",    matchController.getMatches
);

router.get(
    "/:id/balls", matchController.getBalls
);

router.get(
    "/:id", matchController.getMatch
);

// Admin simulation

router.post(
    "/:id/simulate", authMiddleware.authenticate, authMiddleware.authorize("admin"), simulationController.simulate
);

// Submit prediction

router.post(

    "/:id/predictions",

    authMiddleware.authenticate,

    authMiddleware.authorize("fan"),

    validateMiddleware.validate(
        predictionValidator.predictionSchema
    ),

    predictionController.submitPrediction
);

// Get fan predictions

router.get(

    "/:id/predictions/me",

    authMiddleware.authenticate,

    authMiddleware.authorize("fan"),

    predictionController.getMyPredictions
);

// Public leaderboard

router.get(

    "/:id/leaderboard",

    leaderboardController.getLeaderboard
);

export default router;