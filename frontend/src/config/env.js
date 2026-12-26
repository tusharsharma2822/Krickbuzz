const requiredVariables = [
    "VITE_API_BASE_URL",
    "VITE_WS_BASE_URL"
];

for (const variable of requiredVariables) {
    if (!import.meta.env[variable]) {
        throw new Error(
            `Missing environment variable: ${variable}`
        );
    }
}

export const env = Object.freeze({
    APP_NAME:
        import.meta.env.VITE_APP_NAME || "Krikbuzz Live",

    API_BASE_URL:
        import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, ""),

    WS_BASE_URL:
        import.meta.env.VITE_WS_BASE_URL,

    DEMO_MATCH_ID:
        import.meta.env.VITE_DEMO_MATCH_ID || "demo"
});