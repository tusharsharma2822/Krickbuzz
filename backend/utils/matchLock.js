
import { randomUUID } from "node:crypto";

import { redisClient }
    from "../config/redis.js";

import ApiError
    from "./ApiError.js";

import * as clusterConfig
    from "../config/cluster.js";

const LOCK_TTL_MS = 30000;

const RELEASE_LOCK_SCRIPT = `
if redis.call("GET", KEYS[1]) == ARGV[1] then
    return redis.call("DEL", KEYS[1])
end
return 0
`;

const RENEW_LOCK_SCRIPT = `
if redis.call("GET", KEYS[1]) == ARGV[1] then
    return redis.call("PEXPIRE", KEYS[1], ARGV[2])
end
return 0
`;

export const withMatchLock = async (

    matchId,

    operation

) => {

    const key = `${clusterConfig.getRedisNamespace()}:lock:match:${matchId}`;

    const token = randomUUID();

    const acquired = await redisClient.set(

        key,

        token,

        "PX",

        LOCK_TTL_MS,

        "NX"
    );

    if (acquired !== "OK") {

        throw new ApiError(

            409,

            "Match operation in progress. Try again."
        );
    }

    let renewalTask = null;

    const renewalTimer = setInterval(() => {

        if (renewalTask) {

            return;
        }

        renewalTask = redisClient.eval(

            RENEW_LOCK_SCRIPT,

            1,

            key,

            token,

            LOCK_TTL_MS

        ).then(result => {

            if (Number(result) !== 1) {

                console.error(

                    "Match lock ownership lost:",

                    matchId
                );
            }

        }).catch(error => {

            console.error(

                "Match lock renewal failed:",

                error.message
            );

        }).finally(() => {

            renewalTask = null;
        });

    }, 10000);

    try {

        return await operation();

    } finally {

        clearInterval(renewalTimer);

        if (renewalTask) {

            await renewalTask;
        }

        try {

            await redisClient.eval(

                RELEASE_LOCK_SCRIPT,

                1,

                key,

                token
            );

        } catch (error) {

            console.error(

                "Match lock release failed:",

                error.message
            );
        }
    }
};
