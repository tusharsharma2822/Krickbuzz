import * as roomManager from "../websocket/roomManager.js";

export const publishBall = (ball) => {
    return roomManager.broadcastToRoom(
        ball.matchId,
        {
            ...ball,
            type: "ball"
        }
    );
};

export const publishEvent = (
    matchId,
    event
) => {
    return roomManager.broadcastToRoom(
        matchId,
        event
    );
};