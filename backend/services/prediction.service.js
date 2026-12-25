
import Match from "../models/match.model.js";
import Ball from "../models/ball.model.js";
import Prediction from "../models/prediction.model.js";

import ApiError from "../utils/ApiError.js";

import * as predictionUtils from "../utils/prediction.js";

import * as matchLock from "../utils/matchLock.js";

export const submitPrediction = async (
    matchId,
    userId,
    data
) => {

    return matchLock.withMatchLock(

        matchId,

        async () => {

            const match = await Match.findOne({
                matchId
            });

            if (!match) {

                throw new ApiError(
                    404,
                    "Match not found"
                );
            }

            if (match.status !== "live") {

                throw new ApiError(
                    409,
                    "Match is not live"
                );
            }

            const latestBall = await Ball.findOne({
                matchId
            }).sort({ seq: -1 }).lean();

            if (
                latestBall &&
                latestBall.seq > match.lastSeq
            ) {

                throw new ApiError(
                    409,
                    "Scoreboard recovery in progress"
                );
            }

            const {
                innings,
                over,
                bucket
            } = data;

            if (
                innings !== match.currentInnings
            ) {

                throw new ApiError(
                    400,
                    "Invalid innings"
                );
            }

            if (over >= match.totalOvers) {

                throw new ApiError(
                    400,
                    "Invalid over number"
                );
            }

            const currentInnings =
                match.innings[innings - 1];

            const currentOver = Math.floor(
                currentInnings.legalBalls / 6
            );

            if (over < currentOver) {

                throw new ApiError(
                    409,
                    "Prediction window is closed"
                );
            }

            const overStarted = await Ball.exists({

                matchId,

                cycle: match.cycle,

                innings,

                over
            });

            if (overStarted) {

                throw new ApiError(
                    409,
                    "Prediction window is closed"
                );
            }

            const filter = {

                userId,

                matchId,

                cycle: match.cycle,

                innings,

                over
            };

            const existing =
                await Prediction.exists(filter);

            if (existing) {

                throw new ApiError(
                    409,
                    "Prediction already submitted"
                );
            }

            try {

                return await Prediction.create({

                    ...filter,

                    bucket
                });

            } catch (error) {

                if (error.code === 11000) {

                    throw new ApiError(
                        409,
                        "Prediction already submitted"
                    );
                }

                throw error;
            }
        }
    );
};

export const getUserPredictions = async (
    matchId,
    userId
) => {

    return Prediction.find({

        matchId,

        userId

    }).sort({

        cycle: -1,

        innings: -1,

        over: -1

    }).lean();
};

export const settleOver = async (
    matchId,
    cycle,
    innings,
    over
) => {

    const balls = await Ball.find({

        matchId,

        cycle,

        innings,

        over

    }).sort({ seq: 1 }).lean();

    const legalBalls = balls.filter(

        ball => ball.isLegal
    ).length;

    if (legalBalls !== 6) {

        return {
            settled: 0,
            actualRuns: null
        };
    }

    const actualRuns =
        predictionUtils.calculateOverRuns(
            balls
        );

    const actualBucket =
        predictionUtils.getBucket(
            actualRuns
        );

    const predictions =
        await Prediction.find({

            matchId,

            cycle,

            innings,

            over,

            status: "pending"

        }).lean();

    if (predictions.length === 0) {

        return {
            settled: 0,
            actualRuns,
            actualBucket
        };
    }

    const operations = predictions.map(

        prediction => ({

            updateOne: {

                filter: {

                    _id: prediction._id,

                    status: "pending"
                },

                update: {

                    $set: {

                        actualRuns,

                        actualBucket,

                        points:
                            predictionUtils.calculatePoints(

                                prediction.bucket,

                                actualBucket
                            ),

                        status: "settled",

                        settledAt: new Date()
                    }
                }
            }
        })
    );

    const result =
        await Prediction.bulkWrite(
            operations
        );

    return {

        settled: result.modifiedCount,

        actualRuns,

        actualBucket
    };
};

export const cancelPendingInnings = async (
    matchId,
    cycle,
    innings
) => {

    return Prediction.updateMany({

        matchId,

        cycle,

        innings,

        status: "pending"

    }, {

        $set: {

            status: "cancelled",

            points: 0,

            settledAt: new Date()
        }
    });
};

export const recoverPendingPredictions =
    async (matchId) => {

    const match = await Match.findOne({
        matchId
    }).lean();

    if (!match) {
        return false;
    }

    const groups = await Prediction.aggregate([

        {
            $match: {
                matchId,
                status: "pending"
            }
        },

        {
            $group: {
                _id: {
                    cycle: "$cycle",
                    innings: "$innings",
                    over: "$over"
                }
            }
        }
    ]);

    let changed = false;

    for (const group of groups) {

        const {
            cycle,
            innings,
            over
        } = group._id;

        const result = await settleOver(
            matchId,
            cycle,
            innings,
            over
        );

        if (result.settled > 0) {
            changed = true;
        }

        const inningsEnded =
            cycle < match.cycle ||
            (
                cycle === match.cycle &&
                (
                    match.status === "completed" ||
                    innings < match.currentInnings ||
                    match.innings[innings - 1]?.completed
                )
            );

        if (inningsEnded) {

            const cancelled =
                await Prediction.updateMany({

                    matchId,
                    cycle,
                    innings,
                    over,
                    status: "pending"

                }, {

                    $set: {
                        status: "cancelled",
                        points: 0,
                        settledAt: new Date()
                    }
                });

            if (cancelled.modifiedCount > 0) {
                changed = true;
            }
        }
    }

    return changed;
};
