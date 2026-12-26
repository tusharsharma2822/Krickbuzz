import { env } from "../config/env.js";

export const CONNECTION_STATUS = Object.freeze({
    IDLE: "idle",
    CONNECTING: "connecting",
    SYNCHRONIZING: "synchronizing",
    CONNECTED: "connected",
    RECONNECTING: "reconnecting",
    DISCONNECTED: "disconnected"
});

export const calculateReconnectDelay = (
    attempt,
    random = Math.random
) => {
    const base = Math.min(
        1000 * 2 ** Math.min(attempt, 5),
        30000
    );

    return Math.min(
        30000,
        Math.round(base * (0.8 + random() * 0.4))
    );
};

export const buildWebSocketUrl = (
    matchId,
    since = 0
) => {
    const url = new URL(env.WS_BASE_URL);

    url.searchParams.set("matchId", matchId);
    url.searchParams.set("since", String(since));

    return url.toString();
};

export const createMatchSocket = ({
    matchId,
    getSince,
    onEvent,
    onStatus = () => {},
    WebSocketImpl = globalThis.WebSocket
}) => {
    let socket = null;
    let reconnectTimer = null;
    let connectionTimer = null;

    let stopped = true;
    let attempts = 0;
    let generation = 0;

    const clearTimers = () => {
        clearTimeout(reconnectTimer);
        clearTimeout(connectionTimer);

        reconnectTimer = null;
        connectionTimer = null;
    };

    const detachSocket = () => {
        if (!socket) return;

        const previous = socket;

        socket = null;

        previous.onopen = null;
        previous.onmessage = null;
        previous.onerror = null;
        previous.onclose = null;

        if (previous.readyState < 2) {
            previous.close();
        }
    };

    const scheduleReconnect = () => {
        if (stopped || reconnectTimer !== null) {
            return;
        }

        clearTimeout(connectionTimer);

        onStatus(
            CONNECTION_STATUS.RECONNECTING
        );

        const delay = calculateReconnectDelay(
            attempts++
        );

        reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connect();
        }, delay);
    };

    const connect = () => {
        if (stopped) return;

        clearTimers();
        detachSocket();

        const currentGeneration = ++generation;

        onStatus(
            attempts === 0
                ? CONNECTION_STATUS.CONNECTING
                : CONNECTION_STATUS.RECONNECTING
        );

        try {
            socket = new WebSocketImpl(
                buildWebSocketUrl(
                    matchId,
                    getSince()
                )
            );
        } catch {
            scheduleReconnect();
            return;
        }

        const currentSocket = socket;

        const isActive = () =>
            !stopped &&
            generation === currentGeneration &&
            socket === currentSocket;

        connectionTimer = setTimeout(() => {
            if (!isActive()) return;

            reconnect();
        }, 60000);

        currentSocket.onopen = () => {
            if (!isActive()) return;

            onStatus(
                CONNECTION_STATUS.SYNCHRONIZING
            );
        };

        currentSocket.onmessage = (message) => {
            if (!isActive()) return;

            let event;

            try {
                event = JSON.parse(message.data);
            } catch {
                return;
            }

            if (
                !event ||
                typeof event.type !== "string"
            ) {
                return;
            }

            if (
                event.matchId &&
                event.matchId !== matchId
            ) {
                return;
            }

            if (event.type === "connected") {
                clearTimeout(connectionTimer);
            }

            onEvent(event);
        };

        currentSocket.onerror = () => {
            if (!isActive()) return;

            reconnect();
        };

        currentSocket.onclose = () => {
            if (!isActive()) return;

            socket = null;

            scheduleReconnect();
        };
    };

    const markSynchronized = () => {
        attempts = 0;

        onStatus(
            CONNECTION_STATUS.CONNECTED
        );
    };

    const reconnect = () => {
        if (stopped) return;

        generation++;

        clearTimers();
        detachSocket();
        scheduleReconnect();
    };

    const start = () => {
        if (!stopped) return;

        stopped = false;
        attempts = 0;

        connect();
    };

    const stop = () => {
        stopped = true;
        generation++;

        clearTimers();
        detachSocket();

        onStatus(
            CONNECTION_STATUS.DISCONNECTED
        );
    };

    return {
        start,
        stop,
        reconnect,
        markSynchronized
    };
};