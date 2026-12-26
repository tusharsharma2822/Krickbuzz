import Match from "../models/match.model.js";
import Ball from "../models/ball.model.js";

import ApiError from "../utils/ApiError.js";

import * as scoring from "../utils/scoring.js";

export const getMatchStats = async (matchId) => {

    const match = await Match.findOne({

        matchId

    }).lean();

    if (!match) {

        throw new ApiError(

            404,

            "Match not found"
        );
    }

    const innings = match.innings.find(

        item => item.number === match.currentInnings
    );

    if (!innings) {

        throw new ApiError(

            503,

            "Match statistics unavailable"
        );
    }

    const filter = {

        matchId,

        cycle: match.cycle,

        innings: match.currentInnings,

        seq: {

            $lte: match.lastSeq
        }
    };

    const [recentBalls, battingStats] =
        await Promise.all([

            Ball.find(filter)

                .sort({ seq: -1 })

                .limit(12)

                .select("-matchState")

                .lean(),

            Ball.aggregate([

                {

                    $match: filter
                },

                {

                    $group: {

                        _id: "$batter",

                        runs: {

                            $sum: "$runs"
                        },

                        fours: {

                            $sum: {

                                $cond: [

                                    { $eq: ["$runs", 4] },

                                    1,

                                    0
                                ]
                            }
                        },

                        sixes: {

                            $sum: {

                                $cond: [

                                    { $eq: ["$runs", 6] },

                                    1,

                                    0
                                ]
                            }
                        }
                    }
                },

                {

                    $sort: {

                        runs: -1,

                        _id: 1
                    }
                }
            ])
        ]);

    const ballsRemaining = Math.max(

        0,

        match.totalOvers * 6 -
            innings.legalBalls
    );

    const runsRequired = match.target == null

        ? null

        : Math.max(

            0,

            match.target - innings.runs
        );

    return {

        matchId,

        title: match.title,

        cycle: match.cycle,

        status: match.status,

        currentInnings: match.currentInnings,

        battingTeam: innings.battingTeam,

        bowlingTeam: innings.bowlingTeam,

        runs: innings.runs,

        wickets: innings.wickets,

        extras: innings.extras,

        overs: scoring.formatOvers(
            innings.legalBalls
        ),

        runRate: scoring.calculateRunRate(

            innings.runs,

            innings.legalBalls
        ),

        target: match.target,

        runsRequired,

        ballsRemaining,

        requiredRunRate:

            runsRequired !== null &&
            ballsRemaining > 0

                ? Number(

                    (
                        runsRequired * 6 /
                        ballsRemaining
                    ).toFixed(2)
                )

                : null,

        result: match.result,

        lastSeq: match.lastSeq,

        lastBall: recentBalls[0] ?? null,

        recentBalls,

        battingStats
    };
};
