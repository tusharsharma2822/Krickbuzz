import "dotenv/config.js";
import http from "http";
import app from "./app.js";

import { connectDatabase } from "./config/db.js";
import { connectRedis } from "./config/redis.js";

const port = Number(process.env.PORT || 5000);

const server = http.createServer(app);

const startServer = async () => {
    try {
        await connectDatabase();
        await connectRedis();

        server.listen(port, () => {
            console.log(`Server is running on port: ${port}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

server.on("error", (error) => {
    console.error("Server error:", error.message);
    process.exit(1);
});

startServer();