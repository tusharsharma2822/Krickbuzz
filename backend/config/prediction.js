export const PREDICTION_BUCKETS = Object.freeze([
    "0-5",
    "6-10",
    "11+"
]);

export const PREDICTION_POINTS = Object.freeze({
    CORRECT: 10,
    ADJACENT: 3,
    INCORRECT: 0
});

export const PREDICTION_STATUS = Object.freeze({
    PENDING: "pending",
    SETTLED: "settled",
    CANCELLED: "cancelled"
});