import "dotenv/config";
import http from "http";
import app from "./app.js";

import { connectDatabase } from "./config/db.js";
import { connectRedis } from "./config/redis.js";

import Match from "./models/match.model.js";
import Ball from "./models/ball.model.js";

import * as demoService from "./services/demo.service.js";

import User from "./models/user.model.js";

const port = Number(process.env.PORT || 5000);

const server = http.createServer(app);

const startServer = async () => {

    try {

        await connectDatabase();

        await User.createIndexes();

        await connectRedis();

        await Match.createIndexes();

        await Ball.createIndexes();

        await demoService.initializeDemoMatch();

        server.listen(port, () => {

            console.log(
                `Server is running on port: ${port}`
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

    console.error("Server error:", error.message);

    process.exit(1);
});

startServer();