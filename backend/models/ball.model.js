import mongoose from "mongoose";

const ballSchema = new mongoose.Schema({

    matchId: {
        type: String,
        required: true
    },

    seq: {
        type: Number,
        required: true,
        min: 1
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
        required: true
    },

    ball: {
        type: Number,
        required: true
    },

    batter: {
        type: String,
        required: true
    },

    bowler: {
        type: String,
        required: true
    },

    runs: {
        type: Number,
        required: true,
        min: 0
    },

    extraRuns: {
        type: Number,
        default: 0,
        min: 0
    },

    extraType: {
        type: String,
        enum: ["none", "wide", "no-ball"],
        default: "none"
    },

    isLegal: {
        type: Boolean,
        default: true
    },

    isWicket: {
        type: Boolean,
        default: false
    },

    totalRuns: {
        type: Number,
        required: true
    },

    totalWickets: {
        type: Number,
        required: true
    },

    legalBalls: {
        type: Number,
        required: true
    },

    commentary: {
        type: String,
        default: null
    },

    commentaryStatus: {

        type: String,

        enum: ["pending", "completed"],

        default: "pending"
    },

    commentarySource: {

        type: String,

        enum: ["ai", "fallback"],

        default: null
    },

    overs: {
        type: String,
        default: "0.0"
    },

    runRate: {
        type: Number,
        default: 0
    },

    inningsCompleted: {
        type: Boolean,
        default: false
    },

    matchCompleted: {
        type: Boolean,
        default: false
    },

    freeHit: {
        type: Boolean,
        default: false
    },

    matchState: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    }

}, {
    timestamps: true,
    versionKey: false
});

ballSchema.index(
    { matchId: 1, seq: 1 },
    { unique: true }
);

ballSchema.index({
    matchId: 1,
    cycle: 1,
    innings: 1,
    over: 1
});

ballSchema.index({

    matchId: 1,

    commentaryStatus: 1,

    seq: 1
});

const Ball = mongoose.model("Ball", ballSchema);

export default Ball;