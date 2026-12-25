import "dotenv/config";
import http from "node:http";

import app from "./app.js";

import * as database from "./config/db.js";
import * as redis from "./config/redis.js";

import User from "./models/user.model.js";
import Match from "./models/match.model.js";
import Ball from "./models/ball.model.js";
import Prediction from "./models/prediction.model.js";
import Chat from "./models/chat.model.js";

import * as demoService from "./services/demo.service.js";
import * as simulatorWorker from "./workers/simulator.worker.js";
import * as predictionRecoveryWorker from "./workers/predictionRecovery.worker.js";
import * as websocketServer from "./websocket/websocket.server.js";

const PORT = Number(
    process.env.PORT || 4000
);

const DEMO_MATCH_ID =
    process.env.DEMO_MATCH_ID || "demo";

const server = http.createServer(app);

let shuttingDown = false;

const startServer = async () => {

    try {

        await database.connectDatabase();

        await redis.connectRedis();

        await User.createIndexes();

        await Match.createIndexes();

        await Ball.createIndexes();

        await Prediction.createIndexes();

        await Chat.createIndexes();

        await demoService.initializeDemoMatch();

        websocketServer.initializeWebSocket(
            server
        );

        server.listen(PORT, () => {

            console.log(
                `Server running on port ${PORT}`
            );

            console.log(
                `WebSocket running on ws://localhost:${PORT}/ws`
            );

            simulatorWorker.startSimulator(

                DEMO_MATCH_ID,

                Number(
                    process.env.BALL_INTERVAL_MS ||
                    2500
                )
            );

            predictionRecoveryWorker
                .startPredictionRecovery(
                    DEMO_MATCH_ID
                );

            console.log(
                "Prediction recovery worker started"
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

server.on("error", (error) => {

    console.error(
        "Server error:",
        error.message
    );

    process.exit(1);
});

const shutdown = async () => {

    if (shuttingDown) {
        return;
    }

    shuttingDown = true;

    console.log("Shutting down server...");

    try {

        await predictionRecoveryWorker
            .stopPredictionRecovery();

        await simulatorWorker.stopSimulator();

        await websocketServer.closeWebSocket();

        await new Promise((resolve, reject) => {

            server.close((error) => {

                if (error) {
                    return reject(error);
                }

                resolve();
            });
        });

        await redis.disconnectRedis();

        await database.disconnectDatabase();

        console.log(
            "Server stopped successfully"
        );

        process.exit(0);

    } catch (error) {

        console.error(
            "Shutdown failed:",
            error.message
        );

        process.exit(1);
    }
};

process.once("SIGINT", shutdown);

process.once("SIGTERM", shutdown);

startServer();