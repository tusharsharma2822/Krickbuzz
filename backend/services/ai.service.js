import * as geminiConfig from "../config/gemini.js";
import * as aiConfig from "../config/ai.js";
import * as aiRateLimitService from "./aiRateLimit.service.js";

export const generateText = async (prompt) => {

    let timer;

    try {

        const allowed =
            await aiRateLimitService.acquireAIQuota();

        if (!allowed) {

            throw new Error(

                "Shared Gemini quota temporarily exhausted"
            );
        }

        const client =
            geminiConfig.getGeminiClient();

        const timeout = new Promise(

            (_, reject) => {

                timer = setTimeout(() => {

                    reject(

                        new Error("AI request timed out")
                    );

                }, aiConfig.AI_CONFIG.REQUEST_TIMEOUT_MS);
            }
        );

        const response = await Promise.race([

            client.models.generateContent({

                model: geminiConfig.getGeminiModel(),

                contents: prompt
            }),

            timeout
        ]);

        if (!response.text?.trim()) {

            throw new Error("Empty AI response");
        }

        return response.text.trim();

    } finally {

        clearTimeout(timer);
    }
};

export const generateJSON = async (prompt) => {

    const response = await generateText(prompt);

    const cleanedResponse = response

        .replace(/^```(?:json)?\s*/i, "")

        .replace(/\s*```$/, "")

        .trim();

    return JSON.parse(cleanedResponse);
};
