import mongoose from "mongoose";
import { env } from "./env.js";

export const connectDatabase = async () => {

    try {

        const connection = await mongoose.connect(
            env.MONGODB_URI,
            {
                serverSelectionTimeoutMS: 5000,
                maxPoolSize: 20,
                minPoolSize: 2
            }
        );

        console.log(
            "[MONGODB] Connected successfully"
        );

        console.log(
            `[MONGODB] Host: ${connection.connection.host}`
        );

        console.log(
            `[MONGODB] Database: ${connection.connection.name}`
        );

        return connection;

    } catch (error) {

        console.error(
            "[MONGODB] Connection failed:",
            error.message
        );

        throw error;
    }
};

mongoose.connection.on("disconnected", () => {

    console.warn("[MONGODB] Disconnected");

});

mongoose.connection.on("error", (error) => {

    console.error(
        "[MONGODB] Connection error:",
        error.message
    );

});

export const disconnectDatabase = async () => {

    await mongoose.disconnect();

    console.log("[MONGODB] Connection closed");

};