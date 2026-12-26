export const PREDICTION_BUCKETS = Object.freeze([
    "0-5",
    "6-10",
    "11+"
]);

export const getPredictionTarget = (
    match,
    balls = []
) => {
    if (
        !match ||
        match.status !== "live"
    ) {
        return null;
    }

    const innings = match.innings?.find(
        item =>
            item.number === match.currentInnings
    );

    if (
        !innings ||
        innings.completed ||
        !Number.isSafeInteger(innings.legalBalls) ||
        innings.legalBalls < 0 ||
        innings.wickets >= 10
    ) {
        return null;
    }

    const currentOver = Math.floor(
        innings.legalBalls / 6
    );

    const currentOverStarted =
        innings.legalBalls % 6 !== 0 ||
        balls.some(ball =>
            ball.cycle === match.cycle &&
            ball.innings === match.currentInnings &&
            ball.over === currentOver
        );

    const targetOver = currentOverStarted
        ? currentOver + 1
        : currentOver;

    if (targetOver >= match.totalOvers) {
        return null;
    }

    return {
        cycle: match.cycle,
        innings: match.currentInnings,
        over: targetOver
    };
};

export const findExistingPrediction = (
    predictions,
    target
) => {
    if (!target) return null;

    return predictions.find(prediction =>
        prediction.cycle === target.cycle &&
        prediction.innings === target.innings &&
        prediction.over === target.over
    ) || null;
};

export const calculateTotalPoints = (
    predictions
) => {
    return predictions.reduce(
        (total, prediction) => {
            if (prediction.status !== "settled") {
                return total;
            }

            return total +
                (Number(prediction.points) || 0);
        },
        0
    );
};

export const isValidBucket = (bucket) => {
    return PREDICTION_BUCKETS.includes(bucket);
};

export const getPredictionError = (error) => {
    const status = error.response?.status;

    if (status === 401) {
        return "Please sign in again.";
    }

    if (status === 403) {
        return "Only fan accounts can submit predictions.";
    }

    if (status === 409) {
        return error.response?.data?.message ||
            "This over is locked or already predicted.";
    }

    if (status === 429) {
        return "Too many requests. Please try again.";
    }

    return error.response?.data?.message ||
        "Unable to complete prediction request.";
};