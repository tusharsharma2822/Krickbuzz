import { randomUUID } from "node:crypto";

import { redisClient } from "../config/redis.js";

import * as clusterConfig from "../config/cluster.js";

const RATE_LIMIT_SCRIPT = `
local time = redis.call("TIME")
local now = time[1] * 1000 + math.floor(time[2] / 1000)

local window = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])

redis.call(
    "ZREMRANGEBYSCORE",
    KEYS[1],
    "-inf",
    now - window
)

local count = redis.call("ZCARD", KEYS[1])

if count >= limit then
    return 0
end

redis.call("ZADD", KEYS[1], now, ARGV[3])
redis.call("PEXPIRE", KEYS[1], window)

return 1
`;

export const acquireAIQuota = async () => {

    const result = await redisClient.eval(

        RATE_LIMIT_SCRIPT,

        1,

        "krikbuzz:gemini:global-rate",

        clusterConfig.CLUSTER_CONFIG
            .GEMINI_RATE_WINDOW_MS,

        clusterConfig.CLUSTER_CONFIG
            .GEMINI_RATE_LIMIT,

        randomUUID()
    );

    return Number(result) === 1;
};
