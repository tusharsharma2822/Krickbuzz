export const STORAGE_KEYS = Object.freeze({
    TOKEN: "krikbuzz_token"
});

export const API_ENDPOINTS = Object.freeze({
    HEALTH: "/health",

    AUTH: {
        SIGNUP: "/auth/signup",
        LOGIN: "/auth/login",
        ME: "/auth/me"
    },

    MATCHES: "/matches"
});

export const WS_EVENTS = Object.freeze({
    CONNECTED: "connected",
    BALL: "ball",
    CHAT: "chat",
    COMMENTARY: "commentary",
    LEADERBOARD: "leaderboard",
    ERROR: "error"
});

export const PREDICTION_BUCKETS = Object.freeze([
    "0-5",
    "6-10",
    "11+"
]);