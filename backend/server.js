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

const PORT = Number(process.env.PORT || 4000);

const server = http.createServer(app);

const startServer = async () => {

    try {

        // MongoDB Connection
        await database.connectDatabase();

        // Redis Connection
        await redis.connectRedis();

        // Initialize Database Indexes
        await User.createIndexes();
        await Match.createIndexes();
        await Ball.createIndexes();

        // Initialize Demo Match
        await demoService.initializeDemoMatch();

        // Start HTTP Server
        server.listen(PORT, () => {

            console.log(
                `Server running on port ${PORT}`
            );

            // Start Always-Live Simulator
            simulatorWorker.startSimulator(

                process.env.DEMO_MATCH_ID || "demo",

                Number(
                    process.env.BALL_INTERVAL_MS || 2500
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

// Graceful Shutdown
const shutdown = async () => {

    console.log("Shutting down server...");

    try {

        await simulatorWorker.stopSimulator();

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

        console.log("Server stopped successfully");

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