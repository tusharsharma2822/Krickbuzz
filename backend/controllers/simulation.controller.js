import * as simulationService from "../services/simulation.service.js";

import * as matchValidator from "../validators/match.validator.js";

export const simulate = async (
    req,
    res,
    next
) => {

    try {

        const matchId =
            matchValidator.matchIdSchema.parse(
                req.params.id
            );

        const ball =
            await simulationService.simulateBall(
                matchId
            );

        return res.status(200).json({

            message:
                "Ball simulated successfully",

            ball
        });

    } catch (error) {

        next(error);
    }
};