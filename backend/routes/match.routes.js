import { Router } from "express";

import * as matchController from "../controllers/match.controller.js";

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

export default router;