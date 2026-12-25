
import "dotenv/config";
import http from "node:http";

import app from "./app.js";

import * as database from "./config/db.js";
import * as redis from "./config/redis.js";

import User from "./models/user.model.js";
import Match from "./models/match.model.js";
import Ball from "./models/ball.model.js";

import * as demoService from "./services/demo.service.js";

import * as simulatorWorker from "./workers/simulator.worker.js";

import * as websocketServer from "./websocket/websocket.server.js";

const PORT = Number(
    process.env.PORT || 4000
);

const server = http.createServer(app);

let shuttingDown = false;

const startServer = async () => {

    try {

        // Connect MongoDB

        await database.connectDatabase();

        // Connect Redis

        await redis.connectRedis();

        // Initialize indexes

        await User.createIndexes();

        await Match.createIndexes();

        await Ball.createIndexes();

        // Initialize demo match

        await demoService.initializeDemoMatch();

        // Initialize WebSocket

        websocketServer.initializeWebSocket(
            server
        );

        // Start HTTP Server

        server.listen(PORT, () => {

            console.log(

                `Server running on port ${PORT}`
            );

            console.log(

                `WebSocket running on ws://localhost:${PORT}/ws`
            );

            // Start continuous simulator

            simulatorWorker.startSimulator(

                process.env.DEMO_MATCH_ID ||
                "demo",

                Number(

                    process.env.BALL_INTERVAL_MS ||
                    2500
                )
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

    console.log(
        "Shutting down server..."
    );

    try {

        // Stop new ball generation

        await simulatorWorker.stopSimulator();

        // Close WebSocket clients

        await websocketServer.closeWebSocket();

        // Close HTTP server

        await new Promise((resolve, reject) => {

            server.close((error) => {

                if (error) {

                    return reject(error);
                }

                resolve();
            });
        });

        // Disconnect Redis

        await redis.disconnectRedis();

        // Disconnect MongoDB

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