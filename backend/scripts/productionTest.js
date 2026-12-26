import WebSocket from "ws";

const BASE_URL = (
    process.argv[2] ||
    "https://krickbuzz-2dkp.onrender.com"
).replace(/\/+$/, "");

const REQUIRED_BALLS = 10;

const runTest = async () => {
    console.log("\nStarting production tests...\n");

    // 1. REST API verification
    const endpoints = [
        "/api/health",
        "/api/matches",
        "/api/matches/demo",
        "/api/matches/demo/leaderboard",
        "/api/matches/demo/chat?limit=10"
    ];

    let match;

    for (const endpoint of endpoints) {
        const response = await fetch(
            `${BASE_URL}${endpoint}`,
            { signal: AbortSignal.timeout(60000) }
        );

        if (!response.ok) {
            throw new Error(
                `${endpoint} failed: ${response.status}`
            );
        }

        const data = await response.json();

        if (endpoint === "/api/health" &&
            data.status !== "ok") {
            throw new Error("Invalid health response");
        }

        if (endpoint === "/api/matches/demo") {
            match = data.match;
        }

        console.log(`[PASS] ${endpoint}`);
    }

    if (!Number.isSafeInteger(match?.lastSeq)) {
        throw new Error("Invalid match sequence");
    }

    // 2. WebSocket verification
    const wsURL = new URL(BASE_URL);

    wsURL.protocol =
        wsURL.protocol === "https:" ? "wss:" : "ws:";

    wsURL.pathname = "/ws";

    wsURL.search = new URLSearchParams({
        matchId: "demo",
        since: String(match.lastSeq)
    }).toString();

    const socket = new WebSocket(wsURL);

    let received = 0;
    let previousSeq = match.lastSeq;
    let highWater = null;
    let previousTime = null;

    const intervals = [];

    try {
        await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                fail(new Error("WebSocket test timed out"));
            }, 60000);

            const fail = (error) => {
                clearTimeout(timeout);
                reject(error);
            };

            socket.on("message", (raw) => {
                try {
                    const event = JSON.parse(raw.toString());

                    if (event.type === "connected") {
                        highWater = event.latestSeq;
                        console.log("[PASS] WebSocket connected");
                        return;
                    }

                    if (event.type === "error") {
                        throw new Error(
                            event.message || "WebSocket error"
                        );
                    }

                    if (event.type !== "ball") return;

                    if (event.seq !== previousSeq + 1) {
                        throw new Error(
                            `Sequence mismatch: ${event.seq}`
                        );
                    }

                    previousSeq = event.seq;

                    // Exclude historical replay from timing
                    if (highWater === null ||
                        event.seq <= highWater) return;

                    const now = performance.now();

                    if (previousTime !== null) {
                        const interval = now - previousTime;

                        intervals.push(interval);

                        console.log(
                            `Ball ${event.seq} | ` +
                            `${interval.toFixed(2)} ms`
                        );
                    } else {
                        console.log(`Ball ${event.seq} received`);
                    }

                    previousTime = now;
                    received++;

                    if (received === REQUIRED_BALLS) {
                        clearTimeout(timeout);
                        resolve();
                    }
                } catch (error) {
                    fail(error);
                }
            });

            socket.on("error", fail);

            socket.on("close", () => {
                if (received < REQUIRED_BALLS) {
                    fail(new Error("Unexpected disconnection"));
                }
            });
        });
    } finally {
        socket.terminate();
    }

    const average = intervals.reduce(
        (sum, value) => sum + value, 0
    ) / intervals.length;

    const maximum = Math.max(...intervals);

    console.log("\n========== TEST RESULTS ==========");
    console.log("REST APIs          : PASS");
    console.log("WebSocket          : PASS");
    console.log("Sequence Integrity : PASS");
    console.log("Live Balls         :", received);
    console.log("Average Interval   :", average.toFixed(2), "ms");
    console.log("Maximum Interval   :", maximum.toFixed(2), "ms");

    if (maximum > 3000) {
        throw new Error("Ball delivery interval exceeded 3s");
    }

    console.log("\nALL SMOKE TESTS PASSED");
};

runTest().catch((error) => {
    console.error("\nTEST FAILED:", error.message);
    process.exitCode = 1;
});