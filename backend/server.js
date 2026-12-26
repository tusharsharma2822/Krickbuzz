import "dotenv/config";
import http from "http";
import app from "./app.js";
import { env } from "./config/env.js";

import * as database from "./config/db.js";
import * as redis from "./config/redis.js";
import * as clusterConfig from "./config/cluster.js";

// Models

import User from "./models/user.model.js";
import Match from "./models/match.model.js";
import Ball from "./models/ball.model.js";
import Prediction from "./models/prediction.model.js";
import Chat from "./models/chat.model.js";

// Services

import * as demoService from "./services/demo.service.js";
import * as pubsubService from "./services/pubsub.service.js";

// WebSocket

import * as websocketServer from "./websocket/websocket.server.js";

// Workers

import * as simulatorWorker from "./workers/simulator.worker.js";
import * as predictionRecoveryWorker from "./workers/predictionRecovery.worker.js";
import * as commentaryWorker from "./workers/commentary.worker.js";

const server = http.createServer(app);

const cluster =
    clusterConfig.CLUSTER_CONFIG;

let isShuttingDown = false;

// Start Server

const startServer = async () => {

    try {

        await database.connectDatabase();

        await redis.connectRedis();

        await Promise.all([

            User.createIndexes(),

            Match.createIndexes(),

            Ball.createIndexes(),

            Prediction.createIndexes(),

            Chat.createIndexes()
        ]);

        console.log("Database indexes created");

        await demoService.initializeDemoMatch();

        websocketServer.initializeWebSocket(server);

        await pubsubService.initializePubSub();

        server.listen(env.PORT, () => {

            console.log(

                `Server running on port ${env.PORT}`
            );

            console.log(

                `Instance: ${cluster.INSTANCE_ID}`
            );

            console.log(

                `Environment: ${env.NODE_ENV}`
            );

            if (cluster.ENABLE_BACKGROUND_WORKERS) {

                console.log(

                    "Background workers: ENABLED"
                );

                simulatorWorker.startSimulator(

                    env.DEMO_MATCH_ID,

                    env.BALL_INTERVAL_MS
                );

                predictionRecoveryWorker
                    .startPredictionRecovery(

                        env.DEMO_MATCH_ID
                    );

                commentaryWorker
                    .startCommentaryWorker(

                        env.DEMO_MATCH_ID
                    );

            } else {

                console.log(

                    "Background workers: DISABLED"
                );
            }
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

        if (cluster.ENABLE_BACKGROUND_WORKERS) {

            await simulatorWorker.stopSimulator();

            await predictionRecoveryWorker
                .stopPredictionRecovery();

            await commentaryWorker
                .stopCommentaryWorker();
        }

        await pubsubService.closePubSub();

        await websocketServer.closeWebSocket();

        if (server.listening) {

            await new Promise((resolve, reject) => {

                server.close(error => {

                    if (error) {

                        reject(error);

                    } else {

                        resolve();
                    }
                });
            });
        }

        await redis.disconnectRedis();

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

process.on("SIGINT", () => {

    void shutdown("SIGINT");
});

process.on("SIGTERM", () => {

    void shutdown("SIGTERM");
});

startServer();