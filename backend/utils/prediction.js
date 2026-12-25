import * as predictionConfig from "../config/prediction.js";

export const getBucket = (runs) => {

    if (!Number.isInteger(runs) || runs < 0) {

        throw new Error("Invalid over runs");
    }

    if (runs <= 5) {
        return "0-5";
    }

    if (runs <= 10) {
        return "6-10";
    }

    return "11+";
};

export const calculatePoints = (
    predictedBucket,
    actualBucket
) => {

    const predictedIndex =
        predictionConfig.PREDICTION_BUCKETS.indexOf(
            predictedBucket
        );

    const actualIndex =
        predictionConfig.PREDICTION_BUCKETS.indexOf(
            actualBucket
        );

    if (
        predictedIndex === -1 ||
        actualIndex === -1
    ) {

        throw new Error("Invalid prediction bucket");
    }

    const difference = Math.abs(
        predictedIndex - actualIndex
    );

    if (difference === 0) {

        return predictionConfig.PREDICTION_POINTS.CORRECT;
    }

    if (difference === 1) {

        return predictionConfig.PREDICTION_POINTS.ADJACENT;
    }

    return predictionConfig.PREDICTION_POINTS.INCORRECT;
};

export const calculateOverRuns = (balls) => {

    return balls.reduce((total, ball) => {

        return total +
            ball.runs +
            (ball.extraRuns ?? 0);

    }, 0);
};