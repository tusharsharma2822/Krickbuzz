import * as predictionService from "../services/prediction.service.js";
import * as leaderboardService from "../services/leaderboard.service.js";
import * as realtimeService from "../services/realtime.service.js";

export const publishLeaderboard = async (
    matchId
) => {

    const leaderboard =
        await leaderboardService.getLeaderboard(
            matchId
        );

    realtimeService.publishEvent(

        matchId,

        {

            type: "leaderboard",

            matchId,

            leaderboard
        }
    );
};

export const processBall = async (ball) => {

    let changed = false;

    const overCompleted =
        ball.isLegal &&
        ball.legalBalls % 6 === 0;

    if (overCompleted) {

        const result =
            await predictionService.settleOver(

                ball.matchId,

                ball.cycle,

                ball.innings,

                ball.over
            );

        changed = result.settled > 0;
    }

    if (ball.inningsCompleted) {

        const result =
            await predictionService.cancelPendingInnings(

                ball.matchId,

                ball.cycle,

                ball.innings
            );

        changed =
            changed || result.modifiedCount > 0;
    }

    if (changed) {

        await publishLeaderboard(
            ball.matchId
        );
    }
};

export const recoverPredictions = async (
    matchId
) => {

    const changed =
        await predictionService.recoverPendingPredictions(
            matchId
        );

    if (changed) {

        await publishLeaderboard(matchId);
    }
};