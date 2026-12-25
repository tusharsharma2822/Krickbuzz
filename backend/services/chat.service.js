import Chat from "../models/chat.model.js";
import Match from "../models/match.model.js";
import ApiError from "../utils/ApiError.js";

import * as moderationService from "./moderation.service.js";
import * as realtimeService from "./realtime.service.js";

const formatMessage = (message) => ({

    id: message._id.toString(),

    matchId: message.matchId,

    userId: message.userId.toString(),

    name: message.name,

    text: message.text,

    createdAt: message.createdAt
});

export const sendMessage = async (
    matchId,
    user,
    text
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

    const moderation =
        await moderationService.moderateMessage(
            text
        );

    if (!moderation.approved) {

        throw new ApiError(

            422,

            "Message rejected by content moderation"
        );
    }

    const message = await Chat.create({

        matchId,

        userId: user._id,

        name: user.name,

        text,

        moderationStatus: "approved"
    });

    const chatMessage =
        formatMessage(message);

    realtimeService.publishEvent(

        matchId,

        {

            type: "chat",

            matchId,

            message: chatMessage
        }
    );

    return chatMessage;
};

export const getChatHistory = async (
    matchId,
    limit = 50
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

    const messages = await Chat.find({

        matchId

    }).sort({

        createdAt: -1,

        _id: -1

    }).limit(limit).lean();

    return messages

        .reverse()

        .map(formatMessage);
};
