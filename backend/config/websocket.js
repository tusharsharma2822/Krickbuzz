export const WS_CONFIG = Object.freeze({

    PATH: "/ws",

    HEARTBEAT_INTERVAL: 30000,

    MAX_PAYLOAD: 16 * 1024,

    MAX_BUFFERED_AMOUNT: 1024 * 1024,

    MAX_PENDING_EVENTS: 5000,

    REPLAY_BATCH_SIZE: 500
});

export const WS_EVENTS = Object.freeze({

    CONNECTED: "connected",

    BALL: "ball",

    ERROR: "error",

    CHAT: "chat",

    COMMENTARY: "commentary",

    LEADERBOARD: "leaderboard"
});