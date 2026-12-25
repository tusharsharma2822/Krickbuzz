
import WebSocket from "ws";

import { WS_CONFIG } from "../config/websocket.js";

const rooms = new Map();

export const sendMessage = (socket, data) => {

    if (socket.readyState !== WebSocket.OPEN) {
        return false;
    }

    if (
        socket.bufferedAmount >
        WS_CONFIG.MAX_BUFFERED_AMOUNT
    ) {
        socket.close(1013, "Client too slow");
        return false;
    }

    try {

        socket.send(JSON.stringify(data));

        return true;

    } catch {

        socket.terminate();

        return false;
    }
};

export const joinRoom = (
    matchId,
    socket
) => {

    if (!rooms.has(matchId)) {

        rooms.set(matchId, new Set());
    }

    rooms.get(matchId).add(socket);

    socket.matchId = matchId;
};

export const leaveRoom = (socket) => {

    const matchId = socket.matchId;

    if (!matchId) {
        return;
    }

    const room = rooms.get(matchId);

    if (!room) {
        return;
    }

    room.delete(socket);

    if (room.size === 0) {

        rooms.delete(matchId);
    }
};

export const getRoomSize = (matchId) => {

    return rooms.get(matchId)?.size ?? 0;
};

export const getRoomCount = () => {

    return rooms.size;
};

export const broadcastToRoom = (
    matchId,
    event
) => {

    const room = rooms.get(matchId);

    if (!room) {
        return 0;
    }

    let delivered = 0;

    for (const socket of room) {

        if (
            socket.readyState !==
            WebSocket.OPEN
        ) {
            continue;
        }

        if (socket.isReplaying) {

            if (
                socket.pendingEvents.length >=
                WS_CONFIG.MAX_PENDING_EVENTS
            ) {

                socket.close(
                    1013,
                    "Replay buffer exceeded"
                );

                continue;
            }

            socket.pendingEvents.push(event);

            continue;
        }

        if (event.type === "ball") {

            if (
                event.seq <= socket.lastSeq
            ) {
                continue;
            }

            if (
                event.seq !== socket.lastSeq + 1
            ) {

                socket.close(
                    1012,
                    "Reconnect to recover missed balls"
                );

                continue;
            }
        }

        const sent = sendMessage(
            socket,
            event
        );

        if (sent) {

            if (event.type === "ball") {

                socket.lastSeq = event.seq;
            }

            delivered++;
        }
    }

    return delivered;
};
