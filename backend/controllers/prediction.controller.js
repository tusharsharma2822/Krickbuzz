import * as predictionService from "../services/prediction.service.js";

import * as matchValidator from "../validators/match.validator.js";

export const submitPrediction = async (req,res, next) => {
    try {

        const matchId =
            matchValidator.matchIdSchema.parse(
                req.params.id
            );

        const prediction =
            await predictionService.submitPrediction(

                matchId,

                req.user._id,

                req.body
            );

        return res.status(201).json({

            message: "Prediction submitted successfully",

            prediction
        });

    } catch (error) {

        next(error);
    }
};

export const getMyPredictions = async ( req, res, next ) => {
    try {

        const matchId =
            matchValidator.matchIdSchema.parse(
                req.params.id
            );

        const predictions =
            await predictionService.getUserPredictions(

                matchId,

                req.user._id
            );

        return res.status(200).json({
            predictions
        });

    } catch (error) {

        next(error);
    }
};