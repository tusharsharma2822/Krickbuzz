import "dotenv/config";
import http from "http";
import app from "./app.js";

import { env } from "./config/env.js";

import * as database from "./config/db.js";
import * as redis from "./config/redis.js";

// Models
import User from "./models/user.model.js";
import Match from "./models/match.model.js";
import Ball from "./models/ball.model.js";
import Prediction from "./models/prediction.model.js";
import Chat from "./models/chat.model.js";

// Services
import * as demoService from "./services/demo.service.js";

// WebSocket
import * as websocketServer from "./websocket/websocket.server.js";

// Workers
import * as simulatorWorker from "./workers/simulator.worker.js";
import * as predictionRecoveryWorker from "./workers/predictionRecovery.worker.js";
import * as commentaryWorker from "./workers/commentary.worker.js";

// HTTP Server
const server = http.createServer(app);

let isShuttingDown = false;

// Start Server
const startServer = async () => {

    try {

        // Connect MongoDB

        await database.connectDatabase();

        // Connect Redis

        await redis.connectRedis();

        // Create Database Indexes

        await Promise.all([

            User.createIndexes(),

            Match.createIndexes(),

            Ball.createIndexes(),

            Prediction.createIndexes(),

            Chat.createIndexes()

        ]);

        console.log("Database indexes created");

        // Initialize Demo Match

        await demoService.initializeDemoMatch();

        console.log("Demo match initialized");

        // Initialize WebSocket Server

        websocketServer.initializeWebSocket(server);

        // Start HTTP Server

        server.listen(env.PORT, () => {

            console.log(
                `Server running on port ${env.PORT}`
            );

            console.log(
                `Environment: ${env.NODE_ENV}`
            );

            // Start Ball Simulator

            simulatorWorker.startSimulator(

                env.DEMO_MATCH_ID,

                env.BALL_INTERVAL_MS
            );

            // Start Prediction Recovery Worker

            predictionRecoveryWorker.startPredictionRecovery(

                env.DEMO_MATCH_ID
            );

            // Phase 10: Start AI Commentary Worker

            commentaryWorker.startCommentaryWorker(

                env.DEMO_MATCH_ID
            );

        });

    } catch (error) {

        console.error(

            "Server startup failed:",

            error.message
        );

        process.exit(1);
    }
};

// Graceful Shutdown

const shutdown = async (signal) => {

    if (isShuttingDown) {

        return;
    }

    isShuttingDown = true;

    console.log(
        `${signal} received. Shutting down...`
    );

    try {

        // Stop Ball Simulator

        await simulatorWorker.stopSimulator();

        // Stop Prediction Recovery Worker

        await predictionRecoveryWorker
            .stopPredictionRecovery();

        // Phase 10: Stop AI Commentary Worker

        await commentaryWorker
            .stopCommentaryWorker();

        // Close WebSocket Server

        await websocketServer.closeWebSocket();

        // Close HTTP Server

        if (server.listening) {

            await new Promise((resolve, reject) => {

                server.close((error) => {

                    if (error) {

                        reject(error);

                    } else {

                        resolve();
                    }
                });
            });
        }

        // Disconnect Redis

        await redis.disconnectRedis();

        // Disconnect MongoDB

        await database.disconnectDatabase();

        console.log("Server shutdown completed");

        process.exit(0);

    } catch (error) {

        console.error(

            "Shutdown failed:",

            error.message
        );

        process.exit(1);
    }
};

// Process Events

process.on("SIGINT", () => {

    void shutdown("SIGINT");
});

process.on("SIGTERM", () => {

    void shutdown("SIGTERM");
});

// Start Application

startServer();
