import * as chatService from "../services/chat.service.js";
import * as chatValidator from "../validators/chat.validator.js";
import * as matchValidator from "../validators/match.validator.js";

export const sendMessage = async (req,res,next) => {
    try {

        const matchId =
            matchValidator.matchIdSchema.parse(
                req.params.id
            );

        const message =
            await chatService.sendMessage(

                matchId,

                req.user,

                req.body.text
            );

        return res.status(201).json({

            message
        });

    } catch (error) {

        next(error);
    }
};

export const getChatHistory = async (req,res,next) => {

    try {

        const matchId =
            matchValidator.matchIdSchema.parse(
                req.params.id
            );

        const { limit } =
            chatValidator.chatHistorySchema.parse(
                req.query
            );

        const messages =
            await chatService.getChatHistory(

                matchId,

                limit
            );

        return res.status(200).json({

            messages
        });

    } catch (error) {

        next(error);
    }
};
