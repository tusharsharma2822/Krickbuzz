import Match from "../models/match.model.js";
import Prediction from "../models/prediction.model.js";

import ApiError from "../utils/ApiError.js";

export const getLeaderboard = async (
    matchId
) => {

    const match = await Match.exists({
        matchId
    });

    if (!match) {

        throw new ApiError(
            404,
            "Match not found"
        );
    }

    const leaderboard =
        await Prediction.aggregate([

            {
                $match: {

                    matchId,

                    status: "settled"
                }
            },

            {
                $group: {

                    _id: "$userId",

                    points: {
                        $sum: "$points"
                    },

                    totalPredictions: {
                        $sum: 1
                    },

                    correctPredictions: {

                        $sum: {

                            $cond: [

                                {
                                    $eq: [
                                        "$bucket",
                                        "$actualBucket"
                                    ]
                                },

                                1,

                                0
                            ]
                        }
                    }
                }
            },

            {
                $lookup: {

                    from: "users",

                    localField: "_id",

                    foreignField: "_id",

                    as: "user"
                }
            },

            {
                $unwind: "$user"
            },

            {
                $sort: {

                    points: -1,

                    correctPredictions: -1,

                    _id: 1
                }
            },

            {
                $limit: 100
            },

            {
                $project: {

                    _id: 0,

                    userId: "$_id",

                    name: "$user.name",

                    points: 1,

                    totalPredictions: 1,

                    correctPredictions: 1
                }
            }
        ]);

    return leaderboard.map(

        (user, index) => ({

            rank: index + 1,

            ...user
        })
    );
};