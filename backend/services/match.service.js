import Match from "../models/match.model.js";
import Ball from "../models/ball.model.js";

import ApiError from "../utils/ApiError.js";

import * as scoring from "../utils/scoring.js";

const formatMatch = (match) => {

    const data = match.toObject();

    data.innings = data.innings.map((innings) => ({

        ...innings,

        overs: scoring.formatOvers(
            innings.legalBalls
        ),

        runRate: scoring.calculateRunRate(
            innings.runs,
            innings.legalBalls
        ),

        requiredRunRate:
            innings.number === 2 &&
            data.target !== null

            ? scoring.calculateRequiredRunRate(
                data.target,
                innings.runs,
                innings.legalBalls,
                data.totalOvers
            )

            : null
    }));

    return data;
};

export const getAllMatches = async () => {

    const matches = await Match.find()
        .sort({
            isDemo: -1,
            createdAt: -1
        });

    return matches.map(formatMatch);
};

export const getMatchById = async (matchId) => {

    const match = await Match.findOne({
        matchId
    });

    if (!match) {
        throw new ApiError(
            404,
            "Match not found"
        );
    }

    return formatMatch(match);
};

export const getMatchBalls = async (
    matchId,
    since = 0
) => {

    const matchExists = await Match.exists({
        matchId
    });

    if (!matchExists) {
        throw new ApiError(
            404,
            "Match not found"
        );
    }

    const balls = await Ball.find({

        matchId,

        seq: {
            $gt: since
        }

    })
        .sort({ seq: 1 })
        .select("-matchState")
        .lean();

    return balls.map((ball) => ({

        ...ball,

        type: "ball"

    }));
};