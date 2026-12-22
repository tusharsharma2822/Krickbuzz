import * as matchService from "../services/match.service.js";
import * as matchValidator from "../validators/match.validator.js";

export const getMatches = async (req, res, next) => {

    try {

        const matches =
            await matchService.getAllMatches();

        return res.status(200).json({
            matches
        });

    } catch (error) {

        next(error);

    }
};

export const getMatch = async (req, res, next) => {

    try {

        const matchId =
            matchValidator.matchIdSchema.parse(
                req.params.id
            );

        const match =
            await matchService.getMatchById(
                matchId
            );

        return res.status(200).json({
            match
        });

    } catch (error) {

        next(error);

    }
};

export const getBalls = async (req, res, next) => {

    try {

        const matchId =
            matchValidator.matchIdSchema.parse(
                req.params.id
            );

        const { since } =
            matchValidator.ballsQuerySchema.parse(
                req.query
            );

        const balls =
            await matchService.getMatchBalls(
                matchId,
                since
            );

        return res.status(200).json({
            balls
        });

    } catch (error) {

        next(error);

    }
};