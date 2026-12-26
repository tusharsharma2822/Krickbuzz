
import {

    describe,

    it,

    expect,

    beforeAll,

    beforeEach,

    afterEach,

    afterAll

} from "vitest";

import http from "node:http";

import mongoose from "mongoose";

import WebSocket from "ws";

import app from "../../app.js";

import Match from "../../models/match.model.js";
import Ball from "../../models/ball.model.js";

import * as redis from "../../config/redis.js";

import * as pubsubService from "../../services/pubsub.service.js";

import * as demoService from "../../services/demo.service.js";

import * as simulationService from "../../services/simulation.service.js";

import * as websocketServer from "../../websocket/websocket.server.js";

import * as roomManager from "../../websocket/roomManager.js";

const TEST_DB_URI =

    "mongodb://127.0.0.1:27017/krikbuzz_websocket_test";

let server;

let port;

const clients = new Set();

const waitFor = async (
    condition,
    timeout = 5000
) => {

    const startedAt = Date.now();

    while (!condition()) {

        if (
            Date.now() - startedAt >
            timeout
        ) {

            throw new Error(
                "Timed out waiting for event"
            );
        }

        await new Promise(

            resolve =>
                setTimeout(resolve, 10)
        );
    }
};

const connectClient = (
    matchId = "demo",
    since = 0
) => {

    const messages = [];

    const socket = new WebSocket(

        `ws://127.0.0.1:${port}/ws?` +

        `matchId=${encodeURIComponent(matchId)}` +

        `&since=${since}`
    );

    clients.add(socket);

    socket.on("message", (data) => {

        messages.push(

            JSON.parse(data.toString())
        );
    });

    socket.on("error", () => {});

    return {
        socket,
        messages
    };
};

const getBalls = (client) => {

    return client.messages.filter(

        message =>
            message.type === "ball"
    );
};

const waitForConnected = async (
    client
) => {

    await waitFor(() =>

        client.messages.some(

            message =>
                message.type === "connected"
        )
    );
};

beforeAll(async () => {

    await mongoose.connect(TEST_DB_URI);

    await redis.connectRedis();

    await pubsubService.initializePubSub();

    if (

        mongoose.connection.name !==

        "krikbuzz_websocket_test"

    ) {

        throw new Error(

            "Unsafe test database configuration"
        );
    }

    await Match.createIndexes();

    await Ball.createIndexes();

    server = http.createServer(app);

    websocketServer.initializeWebSocket(
        server
    );

    await new Promise((resolve, reject) => {

        server.once("error", reject);

        server.listen(

            0,

            "127.0.0.1",

            resolve
        );
    });

    port = server.address().port;

}, 30000);

beforeEach(async () => {

    await Ball.deleteMany({});

    await Match.deleteMany({});

    await demoService.initializeDemoMatch();
});

afterEach(async () => {

    for (const socket of clients) {

        socket.terminate();
    }

    clients.clear();

    await waitFor(() =>

        roomManager.getRoomCount() === 0
    );
});

afterAll(async () => {

    try {

        await websocketServer.closeWebSocket();

        await pubsubService.closePubSub();

        await redis.disconnectRedis();

        if (server?.listening) {

            await new Promise(resolve => {

                server.close(resolve);
            });
        }

        if (

            mongoose.connection.readyState === 1 &&

            mongoose.connection.name ===

            "krikbuzz_websocket_test"

        ) {

            await Ball.deleteMany({});

            await Match.deleteMany({});
        }

    } finally {

        await mongoose.disconnect();
    }

}, 30000);

describe("Phase 7 - WebSocket Integration", () => {

    // TEST 1: Connection

    it("should establish a WebSocket connection", async () => {

        const client = connectClient();

        await waitForConnected(client);

        expect(

            client.socket.readyState

        ).toBe(WebSocket.OPEN);

        expect(

            client.messages[0].matchId

        ).toBe("demo");
    });

    // TEST 2: Live ball broadcasting

    it("should broadcast a new simulated ball", async () => {

        const client = connectClient();

        await waitForConnected(client);

        await simulationService.simulateBall(

            "demo",

            { runs: 4 }
        );

        await waitFor(() =>

            getBalls(client).length === 1
        );

        const ball = getBalls(client)[0];

        expect(ball.seq).toBe(1);

        expect(ball.runs).toBe(4);

        expect(ball.totalRuns).toBe(4);
    });

    // TEST 3: Multiple subscribers

    it("should broadcast to multiple clients", async () => {

        const first = connectClient();

        const second = connectClient();

        await Promise.all([

            waitForConnected(first),

            waitForConnected(second)
        ]);

        await simulationService.simulateBall(

            "demo",

            { runs: 6 }
        );

        await waitFor(() =>

            getBalls(first).length === 1 &&

            getBalls(second).length === 1
        );

        expect(

            getBalls(first)[0].seq

        ).toBe(1);

        expect(

            getBalls(second)[0].seq

        ).toBe(1);
    });

    // TEST 4: Historical replay

    it("should replay historical balls in sequence", async () => {

        for (let i = 0; i < 3; i++) {

            await simulationService.simulateBall(

                "demo",

                { runs: 1 }
            );
        }

        const client = connectClient();

        await waitFor(() =>

            getBalls(client).length === 3
        );

        expect(

            getBalls(client).map(

                ball => ball.seq
            )

        ).toEqual([1, 2, 3]);
    });

    // TEST 5: Reconnection cursor

    it("should replay only missed balls after since", async () => {

        for (let i = 0; i < 5; i++) {

            await simulationService.simulateBall(

                "demo",

                { runs: 1 }
            );
        }

        const client = connectClient(

            "demo",

            2
        );

        await waitFor(() =>

            getBalls(client).length === 3
        );

        expect(

            getBalls(client).map(

                ball => ball.seq
            )

        ).toEqual([3, 4, 5]);
    });

    // TEST 6: Replay followed by live

    it("should deliver replay before new live balls", async () => {

        for (let i = 0; i < 3; i++) {

            await simulationService.simulateBall(

                "demo",

                { runs: 1 }
            );
        }

        const client = connectClient(

            "demo",

            1
        );

        await waitForConnected(client);

        await simulationService.simulateBall(

            "demo",

            { runs: 4 }
        );

        await waitFor(() =>

            getBalls(client).length === 3
        );

        expect(

            getBalls(client).map(

                ball => ball.seq
            )

        ).toEqual([2, 3, 4]);
    });

    // TEST 7: Duplicate protection

    it("should not deliver duplicate ball events", async () => {

        const client = connectClient();

        await waitForConnected(client);

        const ball =
            await simulationService.simulateBall(

                "demo",

                { runs: 1 }
            );

        await waitFor(() =>

            getBalls(client).length === 1
        );

        roomManager.broadcastToRoom(

            "demo",

            ball
        );

        await simulationService.simulateBall(

            "demo",

            { runs: 1 }
        );

        await waitFor(() =>

            getBalls(client).some(

                event => event.seq === 2
            )
        );

        expect(

            getBalls(client).map(

                event => event.seq
            )

        ).toEqual([1, 2]);
    });

    // TEST 8: Unknown match

    it("should reject unknown match connections", async () => {

        const client = connectClient(

            "invalid",

            0
        );

        await waitFor(() =>

            client.socket.readyState ===

            WebSocket.CLOSED
        );

        expect(

            client.messages.some(

                message =>

                    message.type === "error"
            )

        ).toBe(true);
    });

    // TEST 9: Invalid sequence

    it("should reject invalid sequence cursor", async () => {

        const client = connectClient(

            "demo",

            -1
        );

        await waitFor(() =>

            client.socket.readyState ===

            WebSocket.CLOSED
        );

        expect(

            client.messages.some(

                message =>

                    message.type === "error"
            )

        ).toBe(true);
    });

    // TEST 10: Room cleanup

    it("should remove disconnected clients from rooms", async () => {

        const client = connectClient();

        await waitForConnected(client);

        expect(

            roomManager.getRoomSize("demo")

        ).toBe(1);

        client.socket.close();

        await waitFor(() =>

            roomManager.getRoomSize("demo") === 0
        );

        expect(

            roomManager.getRoomCount()

        ).toBe(0);
    });

    // TEST 11: Persistent ball history

    it("should persist balls before broadcasting", async () => {

        const client = connectClient();

        await waitForConnected(client);

        await simulationService.simulateBall(

            "demo",

            { runs: 6 }
        );

        await waitFor(() =>

            getBalls(client).length === 1
        );

        const event = getBalls(client)[0];

        const storedBall = await Ball.findOne({

            matchId: "demo",

            seq: event.seq
        });

        expect(storedBall).not.toBeNull();

        expect(storedBall.runs).toBe(6);
    });

    // TEST 12: 50-client fanout

    it("should broadcast to 50 clients within one second", async () => {

        const connectedClients = Array.from(

            { length: 50 },

            () => connectClient()
        );

        await Promise.all(

            connectedClients.map(

                client =>
                    waitForConnected(client)
            )
        );

        expect(

            roomManager.getRoomSize("demo")

        ).toBe(50);

        const startedAt = performance.now();

        await simulationService.simulateBall(

            "demo",

            { runs: 4 }
        );

        await waitFor(() =>

            connectedClients.every(

                client =>

                    getBalls(client).length === 1
            )
        );

        const elapsed =
            performance.now() - startedAt;

        console.log(

            `50-client fanout: ${elapsed.toFixed(2)} ms`
        );

        expect(elapsed).toBeLessThan(1000);

        for (const client of connectedClients) {

            expect(

                getBalls(client)[0].seq

            ).toBe(1);
        }

    }, 15000);

});