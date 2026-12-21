import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({

    PORT: z.coerce.number()
        .int()
        .positive()
        .max(65535)
        .default(5000),

    NODE_ENV: z.enum([
        "development",
        "production",
        "test"
    ]).default("development"),

    APP_NAME: z.string()
        .default("Krikbuzz Live"),

    MONGODB_URI: z.string()
        .min(1),

    REDIS_URL: z.string()
        .regex(/^rediss?:\/\//),

    JWT_SECRET: z.string()
        .min(32),

    JWT_EXPIRES_IN: z.string()
        .default("7d"),

    CLIENT_URL: z.string()
        .url(),

    DEMO_MATCH_ID: z.literal("demo")
        .default("demo"),

    BALL_INTERVAL_MS: z.coerce.number()
        .int()
        .positive()
        .max(3000)
        .default(2500),

    PREDICTION_CORRECT_POINTS: z.coerce.number()
        .int()
        .positive()
        .default(10),

    PREDICTION_ADJACENT_POINTS: z.coerce.number()
        .int()
        .nonnegative()
        .default(3),

    CHAT_RATE_LIMIT: z.coerce.number()
        .int()
        .positive()
        .default(5),

    CHAT_RATE_WINDOW_SECONDS: z.coerce.number()
        .int()
        .positive()
        .default(10),

    GEMINI_API_KEY: z.string()
        .optional(),

    GEMINI_MODEL: z.string()
        .optional()

});

const result = envSchema.safeParse(process.env);

if (!result.success) {

    console.error(
        "[CONFIG] Environment validation failed"
    );

    result.error.issues.forEach((issue) => {
        console.error(
            `${issue.path.join(".")}: ${issue.message}`
        );
    });

    process.exit(1);
}

export const env = Object.freeze(result.data);