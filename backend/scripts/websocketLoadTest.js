
import WebSocket from "ws";

const CLIENT_COUNT = 50;

const BASE_URL =
    "ws://localhost:4000/ws";

const MATCH_URL =
    "http://localhost:4000/matches/demo";

const clients = [];

const deliveries = new Map();

let readyClients = 0;

let finished = false;

let baselineSeq = 0;

let testTimer;

const finish = (success, message) => {

    if (finished) {
        return;
    }

    finished = true;

    clearTimeout(testTimer);

    console.log(message);

    for (const socket of clients) {

        socket.terminate();
    }

    process.exitCode = success ? 0 : 1;
};

const startTest = async () => {

    try {

        const response = await fetch(
            MATCH_URL
        );

        if (!response.ok) {

            throw new Error(
                "Unable to fetch demo match"
            );
        }

        const data = await response.json();

        baselineSeq = data.match.lastSeq;

        console.log(

            `Starting ${CLIENT_COUNT} WebSocket clients`
        );

        console.log(

            `Initial sequence: ${baselineSeq}`
        );

        testTimer = setTimeout(() => {

            finish(

                false,

                "FAIL: Load test timed out"
            );

        }, 30000);

        for (
            let i = 0;
            i < CLIENT_COUNT;
            i++
        ) {

            const socket = new WebSocket(

                `${BASE_URL}?matchId=demo&since=${baselineSeq}`
            );

            clients.push(socket);

            socket.on("message", (data) => {

                if (finished) {
                    return;
                }

                const event = JSON.parse(
                    data.toString()
                );

                if (event.type === "connected") {

                    readyClients++;

                    baselineSeq = Math.max(

                        baselineSeq,

                        event.latestSeq
                    );

                    if (
                        readyClients === CLIENT_COUNT
                    ) {

                        console.log(

                            "All 50 clients connected"
                        );

                        deliveries.clear();
                    }

                    return;
                }

                if (

                    event.type !== "ball" ||

                    readyClients !== CLIENT_COUNT ||

                    event.seq <= baselineSeq

                ) {
                    return;
                }

                const receivedAt =
                    performance.now();

                if (
                    !deliveries.has(event.seq)
                ) {

                    deliveries.set(event.seq, {

                        firstReceived: receivedAt,

                        lastReceived: receivedAt,

                        clients: new Set()
                    });
                }

                const record =
                    deliveries.get(event.seq);

                record.clients.add(i);

                record.lastReceived =
                    receivedAt;

                if (

                    record.clients.size ===

                    CLIENT_COUNT

                ) {

                    const spread =

                        record.lastReceived -

                        record.firstReceived;

                    console.log(

                        `Sequence: ${event.seq}`
                    );

                    console.log(

                        `Received by: ${record.clients.size}/50`
                    );

                    console.log(

                        `Fanout spread: ${spread.toFixed(2)} ms`
                    );

                    finish(

                        spread < 1000,

                        spread < 1000

                            ? "PASS: All clients received the ball"

                            : "FAIL: Fanout spread exceeded one second"
                    );
                }
            });

            socket.on("error", (error) => {

                finish(

                    false,

                    `FAIL: ${error.message}`
                );
            });

            socket.on("close", () => {

                if (!finished) {

                    finish(

                        false,

                        "FAIL: Client disconnected"
                    );
                }
            });
        }

    } catch (error) {

        finish(

            false,

            `FAIL: ${error.message}`
        );
    }
};

startTest();