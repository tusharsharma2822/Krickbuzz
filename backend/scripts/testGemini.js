import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const client = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

console.log("API key configured:",
    Boolean(process.env.GEMINI_API_KEY));

console.log("Model:", process.env.GEMINI_MODEL);

console.time("Gemini Response Time");

try {

    const response = await client.models.generateContent({

        model: process.env.GEMINI_MODEL,

        contents: "Reply with only OK",

        config: {
            maxOutputTokens: 100
        }
    });

    console.log("Response:", response.text);

} catch (error) {

    console.error("Gemini Error:", error.message);
    console.error("Status:", error.status);

} finally {

    console.timeEnd("Gemini Response Time");
}