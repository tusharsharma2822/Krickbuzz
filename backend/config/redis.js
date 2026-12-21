import Redis from "ioredis";
import { env } from "./env.js";

const redisOptions = {

    lazyConnect: true,

    connectTimeout: 10000,

    maxRetriesPerRequest: 3,

    enableReadyCheck: true,

    retryStrategy(times) {

        if (times > 10) {
            return null;
        }

        return Math.min(times * 200, 3000);
    }
};

export const redisClient = new Redis(
    env.REDIS_URL,
    redisOptions
);

export const redisPublisher = new Redis(
    env.REDIS_URL,
    redisOptions
);

export const redisSubscriber = new Redis(
    env.REDIS_URL,
    redisOptions
);

const clients = [

    {
        name: "CLIENT",
        instance: redisClient
    },

    {
        name: "PUBLISHER",
        instance: redisPublisher
    },

    {
        name: "SUBSCRIBER",
        instance: redisSubscriber
    }

];

clients.forEach(({ name, instance }) => {

    instance.on("ready", () => {

        console.log(
            `[REDIS:${name}] Ready`
        );

    });

    instance.on("error", (error) => {

        console.error(
            `[REDIS:${name}]`,
            error.message
        );

    });

    instance.on("reconnecting", () => {

        console.warn(
            `[REDIS:${name}] Reconnecting`
        );

    });

});

export const connectRedis = async () => {

    try {

        await Promise.all(

            clients.map(({ instance }) =>
                instance.connect()
            )

        );

        const response = await redisClient.ping();

        if (response !== "PONG") {

            throw new Error(
                "Unexpected Redis ping response"
            );
        }

        console.log(
            "[REDIS] All connections established"
        );

    } catch (error) {

        console.error(
            "[REDIS] Connection failed:",
            error.message
        );

        throw error;
    }
};

export const disconnectRedis = async () => {

    await Promise.allSettled(

        clients.map(async ({ instance }) => {

            try {

                if (instance.status === "ready") {

                    await instance.quit();

                } else {

                    instance.disconnect();

                }

            } catch {

                instance.disconnect();

            }

        })

    );

    console.log("[REDIS] All connections closed");
};