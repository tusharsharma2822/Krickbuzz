import mongoose from "mongoose";

import { CHAT_CONFIG } from "../config/chat.js";

const chatSchema = new mongoose.Schema({

    matchId: {

        type: String,

        required: true
    },

    userId: {

        type: mongoose.Schema.Types.ObjectId,

        ref: "User",

        required: true
    },

    name: {

        type: String,

        required: true
    },

    text: {

        type: String,

        required: true,

        trim: true,

        maxlength: CHAT_CONFIG.MAX_MESSAGE_LENGTH
    },

    moderationStatus: {

        type: String,

        enum: ["approved"],

        default: "approved"
    }

}, {

    timestamps: true,

    versionKey: false
});

chatSchema.index({

    matchId: 1,

    createdAt: -1,

    _id: -1
});

const Chat = mongoose.model(
    "Chat",
    chatSchema
);

export default Chat;
