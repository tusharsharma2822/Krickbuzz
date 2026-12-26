import { z } from "zod";

import * as aiConfig from "../config/ai.js";

export const askSchema = z.object({

    question: z.string()

        .trim()

        .min(1, "Question cannot be empty")

        .max(
            aiConfig.AI_CONFIG.MAX_QUESTION_LENGTH
        )

}).strict();