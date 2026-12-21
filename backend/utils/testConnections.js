import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { connectRedis, disconnectRedis, redisClient } from "../config/redis.js";

const testConnections = async () => {
    let exitCode = 0;

    try {
        console.log("\n ===== Connection Test Started ===== \n");

        await connectDatabase();

        await connectRedis();

        const redisResponse = await redisClient.ping();

        console.log(`[TEST] Redis response: ${redisResponse}`);

        console.log("\n[TEST] All connection tests passed");
    } catch (error) {
        console.error("\n[TEST] Connection test failed:",error);
    } finally {
        await Promise.allSettled([
            disconnectRedis(),
            disconnectDatabase(),
        ]);

        process.exitCode = exitCode;
    }
};

testConnections();