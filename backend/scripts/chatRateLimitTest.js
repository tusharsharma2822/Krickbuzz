
import { randomUUID } from "node:crypto";

import * as redis from "../config/redis.js";

import * as chatRateLimitService
    from "../services/chatRateLimit.service.js";

const userId = `test-${randomUUID()}`;

const key = `krikbuzz:chat:rate:${userId}`;

try {

    await redis.connectRedis();

    const results = await Promise.all(

        Array.from(

            { length: 6 },

            () => chatRateLimitService
                .checkChatRateLimit(userId)
        )
    );

    const allowed = results.filter(
        result => result
    ).length;

    const rejected = results.length - allowed;

    console.log("Allowed:", allowed);

    console.log("Rejected:", rejected);

    if (allowed !== 5 || rejected !== 1) {

        throw new Error(
            "Rate limit test failed"
        );
    }

    console.log(
        "Waiting for rate limit window to expire..."
    );

    await new Promise(resolve => {

        setTimeout(resolve, 10500);
    });

    const allowedAfterExpiry =
        await chatRateLimitService
            .checkChatRateLimit(userId);

    if (!allowedAfterExpiry) {

        throw new Error(
            "Rate limit did not reset"
        );
    }

    console.log(
        "PASS: Redis sliding-window rate limiter"
    );

} catch (error) {

    console.error(error.message);

    process.exitCode = 1;

} finally {

    try {

        if (redis.redisClient.status === "ready") {

            await redis.redisClient.del(key);
        }

    } finally {

        await redis.disconnectRedis();
    }
}
