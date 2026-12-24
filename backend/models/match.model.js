import mongoose from "mongoose";

const teamSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true
    },

    shortName: {
        type: String,
        required: true
    }

}, { _id: false });

const inningsSchema = new mongoose.Schema({

    number: {
        type: Number,
        required: true
    },

    battingTeam: {
        type: String,
        required: true
    },

    bowlingTeam: {
        type: String,
        required: true
    },

    runs: {
        type: Number,
        default: 0
    },

    wickets: {
        type: Number,
        default: 0
    },

    legalBalls: {
        type: Number,
        default: 0
    },

    extras: {
        type: Number,
        default: 0
    },

    completed: {
        type: Boolean,
        default: false
    },

    strikerIndex: {
        type: Number,
        default: 0
    },

    nonStrikerIndex: {
        type: Number,
        default: 1
    },

    nextBatterIndex: {
        type: Number,
        default: 2
    },

    freeHit: {
        type: Boolean,
        default: false
    }

}, { _id: false });

const matchSchema = new mongoose.Schema({

    matchId: {
        type: String,
        required: true,
        unique: true
    },

    title: {
        type: String,
        required: true
    },

    teamA: {
        type: teamSchema,
        required: true
    },

    teamB: {
        type: teamSchema,
        required: true
    },

    venue: {
        type: String,
        required: true
    },

    format: {
        type: String,
        enum: ["T20", "ODI", "TEST"],
        default: "T20"
    },

    status: {
        type: String,
        enum: ["upcoming", "live", "completed"],
        default: "upcoming"
    },

    totalOvers: {
        type: Number,
        default: 20
    },

    currentInnings: {
        type: Number,
        default: 1
    },

    innings: {
        type: [inningsSchema],
        default: []
    },

    target: {
        type: Number,
        default: null
    },

    lastSeq: {
        type: Number,
        default: 0
    },

    cycle: {
        type: Number,
        default: 1
    },

    isDemo: {
        type: Boolean,
        default: false
    },

    result: {
        type: String,
        default: null
    }

}, {
    timestamps: true,
    versionKey: false
});

matchSchema.index({ status: 1 });

const Match = mongoose.model("Match", matchSchema);

export default Match;