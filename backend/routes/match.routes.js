import { Router } from "express";

import * as matchController from "../controllers/match.controller.js";

import * as simulationController from "../controllers/simulation.controller.js";

import * as authMiddleware from "../middleware/auth.middleware.js";

const router = Router();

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

router.post(
    "/:id/simulate",
    authMiddleware.authenticate,
    authMiddleware.authorize("admin"),
    simulationController.simulate
);

export default router;