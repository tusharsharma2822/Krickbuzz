import { GoogleGenAI } from "@google/genai";

import { env } from "./env.js";

let geminiClient = null;

export const getGeminiClient = () => {

    if (!env.GEMINI_API_KEY) {

        throw new Error(
            "Gemini API key is not configured"
        );
    }

    if (!geminiClient) {

        geminiClient = new GoogleGenAI({
            apiKey: env.GEMINI_API_KEY
        });
    }

    return geminiClient;
};

export const getGeminiModel = () => {

    return env.GEMINI_MODEL ||
        "gemini-3.5-flash-lite";
};