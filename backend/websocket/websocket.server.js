
import WebSocket, {
    WebSocketServer
} from "ws";

import { z } from "zod";

import Match from "../models/match.model.js";
import Ball from "../models/ball.model.js";

import {
    WS_CONFIG,
    WS_EVENTS
} from "../config/websocket.js";

import * as roomManager from "./roomManager.js";

let wss = null;

let heartbeatTimer = null;

const connectionSchema = z.object({

    matchId: z.string()
        .trim()
        .min(1)
        .max(100),

    since: z.coerce.number()
        .int()
        .min(0)
        .max(Number.MAX_SAFE_INTEGER)
});

const sendError = (
    socket,
    message,
    code = 1008
) => {

    roomManager.sendMessage(socket, {

        type: WS_EVENTS.ERROR,

        message
    });

    socket.close(code, message.slice(0, 100));
};

const sendBall = (
    socket,
    ball
) => {

    if (ball.seq <= socket.lastSeq) {

        return true;
    }

    if (
        ball.seq !== socket.lastSeq + 1
    ) {

        socket.close(
            1012,
            "Sequence gap detected"
        );

        return false;
    }

    const sent = roomManager.sendMessage(

        socket,

        {
            ...ball,
            type: WS_EVENTS.BALL
        }
    );

    if (sent) {

        socket.lastSeq = ball.seq;
    }

    return sent;
};

const replayMissedBalls = async (
    socket,
    matchId,
    since,
    highWatermark
) => {

    let cursor = since;

    while (
        cursor < highWatermark &&
        socket.readyState === WebSocket.OPEN
    ) {

        const balls = await Ball.find({

            matchId,

            seq: {

                $gt: cursor,

                $lte: highWatermark
            }

        })

            .sort({ seq: 1 })

            .limit(
                WS_CONFIG.REPLAY_BATCH_SIZE
            )

            .select("-matchState")

            .lean();

        if (balls.length === 0) {

            socket.close(
                1012,
                "Ball history unavailable"
            );

            return false;
        }

        for (const ball of balls) {

            if (!sendBall(socket, ball)) {

                return false;
            }

            cursor = ball.seq;
        }
    }

    return (
        socket.readyState ===
        WebSocket.OPEN
    );
};

const flushPendingEvents = (socket) => {

    const pendingBalls =
        socket.pendingEvents

            .filter(
                event => event.type === "ball"
            )

            .sort(
                (a, b) => a.seq - b.seq
            );

    const otherEvents =
        socket.pendingEvents.filter(

            event => event.type !== "ball"
        );

    for (const ball of pendingBalls) {

        if (!sendBall(socket, ball)) {

            return false;
        }
    }

    for (const event of otherEvents) {

        if (
            !roomManager.sendMessage(
                socket,
                event
            )
        ) {

            return false;
        }
    }

    socket.pendingEvents = [];

    socket.isReplaying = false;

    return true;
};

const handleConnection = async (
    socket,
    request
) => {

    socket.isAlive = true;

    socket.isReplaying = true;

    socket.pendingEvents = [];

    socket.lastSeq = 0;

    socket.on("pong", () => {

        socket.isAlive = true;
    });

    socket.on("close", () => {

        roomManager.leaveRoom(socket);

        socket.pendingEvents = [];
    });

    socket.on("error", (error) => {

        console.error(

            "WebSocket client error:",

            error.message
        );

        roomManager.leaveRoom(socket);
    });

    try {

        const url = new URL(

            request.url,

            "http://localhost"
        );

        const validation =
            connectionSchema.safeParse({

                matchId:
                    url.searchParams.get(
                        "matchId"
                    ),

                since:
                    url.searchParams.get(
                        "since"
                    ) ?? "0"
            });

        if (!validation.success) {

            sendError(
                socket,
                "Invalid connection parameters"
            );

            return;
        }

        const {
            matchId,
            since
        } = validation.data;

        const match = await Match.findOne({

            matchId

        }).lean();

        if (!match) {

            sendError(
                socket,
                "Match not found"
            );

            return;
        }

        if (
            socket.readyState !==
            WebSocket.OPEN
        ) {
            return;
        }

        socket.lastSeq = since;

        // Subscribe BEFORE reading the latest
        // sequence so new events are buffered
        // while historical balls are replayed.

        roomManager.joinRoom(
            matchId,
            socket
        );

        const latestBall =
            await Ball.findOne({

                matchId

            })

                .sort({ seq: -1 })

                .select("seq")

                .lean();

        const highWatermark =
            latestBall?.seq ?? 0;

        if (since > highWatermark) {

            sendError(
                socket,
                "Invalid sequence cursor"
            );

            return;
        }

        const connected =
            roomManager.sendMessage(socket, {

                type: WS_EVENTS.CONNECTED,

                matchId,

                since,

                latestSeq: highWatermark
            });

        if (!connected) {
            return;
        }

        const replayed =
            await replayMissedBalls(

                socket,

                matchId,

                since,

                highWatermark
            );

        if (!replayed) {
            return;
        }

        const flushed =
            flushPendingEvents(socket);

        if (!flushed) {
            return;
        }

        console.log(

            `WebSocket connected: ${matchId} | ` +

            `Clients: ${
                roomManager.getRoomSize(matchId)
            }`
        );

    } catch (error) {

        console.error(

            "WebSocket connection failed:",

            error.message
        );

        sendError(
            socket,
            "Connection initialization failed",
            1011
        );
    }
};

export const initializeWebSocket = (
    server
) => {

    if (wss) {

        return wss;
    }

    wss = new WebSocketServer({

        server,

        path: WS_CONFIG.PATH,

        maxPayload: WS_CONFIG.MAX_PAYLOAD,

        perMessageDeflate: false
    });

    wss.on(
        "connection",
        handleConnection
    );

    wss.on("error", (error) => {

        console.error(

            "WebSocket server error:",

            error.message
        );
    });

    heartbeatTimer = setInterval(() => {

        for (const socket of wss.clients) {

            if (socket.isAlive === false) {

                socket.terminate();

                continue;
            }

            if (
                socket.readyState !==
                WebSocket.OPEN
            ) {
                continue;
            }

            socket.isAlive = false;

            socket.ping();
        }

    }, WS_CONFIG.HEARTBEAT_INTERVAL);

    heartbeatTimer.unref();

    console.log(
        "WebSocket server initialized on /ws"
    );

    return wss;
};

export const closeWebSocket = async () => {

    if (heartbeatTimer) {

        clearInterval(heartbeatTimer);

        heartbeatTimer = null;
    }

    if (!wss) {
        return;
    }

    const currentServer = wss;

    for (const socket of currentServer.clients) {

        socket.terminate();
    }

    await new Promise((resolve, reject) => {

        currentServer.close((error) => {

            if (error) {

                return reject(error);
            }

            resolve();
        });
    });

    wss = null;

    console.log("WebSocket server closed");
};
    