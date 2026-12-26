import "dotenv/config";

import mongoose from "mongoose";

export const CLUSTER_CONFIG = Object.freeze({

    INSTANCE_ID:
        process.env.INSTANCE_ID || "instance-1",

    ENABLE_BACKGROUND_WORKERS:
        process.env.ENABLE_BACKGROUND_WORKERS !== "false",

    GEMINI_RATE_LIMIT: 12,

    GEMINI_RATE_WINDOW_MS: 60000

});

export const getRedisNamespace = () => {

    const databaseName = mongoose.connection.name;

    if (!databaseName) {

        throw new Error("MongoDB connection is not initialized");
    }

    return `krikbuzz:${databaseName}`;
};

export const getEventChannel = () => {

    return `${getRedisNamespace()}:realtime:events`;
};