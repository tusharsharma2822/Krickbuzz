
import WebSocket from "ws";

import { performance } from "node:perf_hooks";

const PORTS = [4000, 4001];

const CLIENTS_PER_INSTANCE = 25;

const TOTAL_CLIENTS = 50;

const REQUIRED_BALLS = 5;

const sockets = [];

const deliveries = new Map();

let targetSeq = null;

const runTest = async () => {

    const response = await fetch(

        "http://localhost:4000/api/matches/demo"
    );

    if (!response.ok) {

        throw new Error("Match API unavailable");
    }

    const { match } = await response.json();

    const since = match.lastSeq;

    if (!Number.isSafeInteger(since)) {

        throw new Error("Invalid match sequence");
    }

    console.log(`Starting from sequence: ${since}`);

    let resolveTest;

    let rejectTest;

    const result = new Promise((resolve, reject) => {

        resolveTest = resolve;

        rejectTest = reject;
    });

    const timeout = setTimeout(() => {

        rejectTest(new Error("Cluster test timed out"));

    }, 45000);

    let readyClients = 0;

    let verifiedBalls = 0;

    let finished = false;

    try {

        for (const port of PORTS) {

            for (let i = 0; i < CLIENTS_PER_INSTANCE; i++) {

                const clientId = `${port}-${i}`;

                const ws = new WebSocket(

                    `ws://localhost:${port}/ws?matchId=demo&since=${since}`
                );

                sockets.push(ws);

                ws.on("error", rejectTest);

                ws.on("close", () => {

                    if (!finished) {

                        rejectTest(

                            new Error(
                                `Client disconnected: ${clientId}`
                            )
                        );
                    }
                });

                let ready = false;

                ws.on("message", raw => {

                    try {

                        const event = JSON.parse(

                            raw.toString()
                        );

                        if (

                            event.type === "connected" &&

                            !ready

                        ) {

                            ready = true;

                            readyClients++;

                            if (readyClients === TOTAL_CLIENTS) {

                                console.log(

                                    "All 50 clients connected"
                                );
                            }

                            return;
                        }

                        if (

                            event.type !== "ball" ||

                            readyClients !== TOTAL_CLIENTS

                        ) {

                            return;
                        }

                        if (targetSeq === null) {

                            // Skip first observed ball to
                            // reduce replay-boundary effects.

                            targetSeq = event.seq + 1;
                        }

                        if (event.seq < targetSeq) {

                            return;
                        }

                        if (!deliveries.has(event.seq)) {

                            deliveries.set(event.seq, {

                                first: performance.now(),

                                clients: new Set(),

                                verified: false
                            });
                        }

                        const delivery =
                            deliveries.get(event.seq);

                        if (delivery.clients.has(clientId)) {

                            throw new Error(

                                `Duplicate ball ${event.seq} for ${clientId}`
                            );
                        }

                        delivery.clients.add(clientId);

                        if (

                            delivery.clients.size === TOTAL_CLIENTS &&

                            !delivery.verified

                        ) {

                            delivery.verified = true;

                            const spread =

                                performance.now() -

                                delivery.first;

                            console.log(

                                `Ball ${event.seq}: 50/50 clients | ` +

                                `${spread.toFixed(2)}ms spread`
                            );

                            if (spread > 1000) {

                                throw new Error(

                                    "Fanout exceeded one second"
                                );
                            }

                            while (

                                deliveries.get(

                                    targetSeq + verifiedBalls

                                )?.verified

                            ) {

                                verifiedBalls++;
                            }

                            if (verifiedBalls >= REQUIRED_BALLS) {

                                finished = true;

                                resolveTest();
                            }
                        }

                    } catch (error) {

                        rejectTest(error);
                    }
                });
            }
        }

        await result;

        console.log("\nCLUSTER TEST PASSED");

        console.log("Instances: 2");

        console.log("Clients: 50");

        console.log("Consecutive balls verified: 5");

    } finally {

        finished = true;

        clearTimeout(timeout);

        for (const ws of sockets) {

            ws.terminate();
        }
    }
};

runTest().catch(error => {

    console.error("CLUSTER TEST FAILED:", error.message);

    process.exitCode = 1;
});