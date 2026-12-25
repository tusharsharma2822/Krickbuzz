
import mongoose from "mongoose";

import {
    PREDICTION_BUCKETS,
    PREDICTION_STATUS
} from "../config/prediction.js";

const predictionSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    matchId: {
        type: String,
        required: true
    },

    cycle: {
        type: Number,
        required: true
    },

    innings: {
        type: Number,
        required: true
    },

    over: {
        type: Number,
        required: true,
        min: 0
    },

    bucket: {
        type: String,
        enum: PREDICTION_BUCKETS,
        required: true
    },

    actualRuns: {
        type: Number,
        default: null
    },

    actualBucket: {
        type: String,
        enum: PREDICTION_BUCKETS,
        default: null
    },

    points: {
        type: Number,
        default: 0
    },

    status: {
        type: String,
        enum: Object.values(PREDICTION_STATUS),
        default: PREDICTION_STATUS.PENDING
    },

    settledAt: {
        type: Date,
        default: null
    }

}, {
    timestamps: true,
    versionKey: false
});

predictionSchema.index({

    userId: 1,
    matchId: 1,
    cycle: 1,
    innings: 1,
    over: 1

}, {
    unique: true
});

predictionSchema.index({

    matchId: 1,
    cycle: 1,
    innings: 1,
    over: 1,
    status: 1
});

predictionSchema.index({
    matchId: 1,
    status: 1,
    userId: 1
});

const Prediction = mongoose.model(
    "Prediction",
    predictionSchema
);

export default Prediction;
