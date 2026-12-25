import { z } from "zod";

import { CHAT_CONFIG } from "../config/chat.js";

export const chatSchema = z.object({

    text: z.string()

        .trim()

        .min(1, "Message cannot be empty")

        .max(CHAT_CONFIG.MAX_MESSAGE_LENGTH)

}).strict();

export const chatHistorySchema = z.object({

    limit: z.coerce.number()

        .int()

        .min(1)

        .max(CHAT_CONFIG.MAX_HISTORY_LIMIT)

        .default(
            CHAT_CONFIG.DEFAULT_HISTORY_LIMIT
        )
});
