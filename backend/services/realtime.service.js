import * as pubsubService from "./pubsub.service.js";

export const publishBall = async (ball) => {

    return pubsubService.publishMatchEvent(

        ball.matchId,

        {

            ...ball,

            type: "ball"
        }
    );
};

export const publishEvent = async (

    matchId,

    event

) => {

    return pubsubService.publishMatchEvent(

        matchId,

        event
    );
};
