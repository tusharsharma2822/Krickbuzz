import { randomUUID } from "node:crypto";

import { redisClient } from "../config/redis.js";

import { CHAT_CONFIG } from "../config/chat.js";

const RATE_LIMIT_SCRIPT = `
    local time = redis.call("TIME")

    local now =
        tonumber(time[1]) * 1000 +
        math.floor(tonumber(time[2]) / 1000)

    local window = tonumber(ARGV[1])
    local limit = tonumber(ARGV[2])
    local member = ARGV[3]

    redis.call(
        "ZREMRANGEBYSCORE",
        KEYS[1],
        "-inf",
        now - window
    )

    local count = redis.call(
        "ZCARD",
        KEYS[1]
    )

    if count >= limit then
        return 0
    end

    redis.call(
        "ZADD",
        KEYS[1],
        now,
        member
    )

    redis.call(
        "PEXPIRE",
        KEYS[1],
        window
    )

    return 1
`;

export const checkChatRateLimit = async (
    userId
) => {

    const key = `krikbuzz:chat:rate:${userId}`;

    const result = await redisClient.eval(

        RATE_LIMIT_SCRIPT,

        1,

        key,

        CHAT_CONFIG.RATE_WINDOW_SECONDS * 1000,

        CHAT_CONFIG.RATE_LIMIT,

        randomUUID()
    );

    return Number(result) === 1;
};
