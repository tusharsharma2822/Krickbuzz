
import {

    redisPublisher,
    redisSubscriber

} from "../config/redis.js";

import * as clusterConfig
    from "../config/cluster.js";

import * as roomManager
    from "../websocket/roomManager.js";

let activeChannel = null;

const handleMessage = (channel, message) => {

    if (channel !== activeChannel) {

        return;
    }

    try {

        const payload = JSON.parse(message);

        if (!payload.matchId || !payload.event?.type) {

            return;
        }

        roomManager.broadcastToRoom(

            payload.matchId,

            payload.event
        );

    } catch (error) {

        console.error(

            "Redis event processing failed:",

            error.message
        );
    }
};

export const initializePubSub = async () => {

    if (activeChannel) {

        return;
    }

    activeChannel = clusterConfig.getEventChannel();

    redisSubscriber.on("message", handleMessage);

    try {

        await redisSubscriber.subscribe(activeChannel);

        console.log(

            `[REDIS PUB/SUB] Subscribed to ${activeChannel}`
        );

    } catch (error) {

        redisSubscriber.off("message", handleMessage);

        activeChannel = null;

        throw error;
    }
};

export const publishMatchEvent = async (

    matchId,

    event

) => {

    const payload = {

        instanceId:
            clusterConfig.CLUSTER_CONFIG.INSTANCE_ID,

        matchId,

        event
    };

    return redisPublisher.publish(

        clusterConfig.getEventChannel(),

        JSON.stringify(payload)
    );
};

export const closePubSub = async () => {

    if (!activeChannel) {

        return;
    }

    try {

        await redisSubscriber.unsubscribe(activeChannel);

    } finally {

        redisSubscriber.off("message", handleMessage);

        activeChannel = null;
    }

    console.log("Redis Pub/Sub stopped");
};
