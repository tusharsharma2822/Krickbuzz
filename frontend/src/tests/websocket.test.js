import {
    describe,
    it,
    expect,
    vi,
    afterEach
} from "vitest";

import {
    MockWebSocket
} from "./setup.js";

import {
    createMatchSocket,
    buildWebSocketUrl,
    calculateReconnectDelay
} from "../services/websocket.service.js";

const clients = [];

const createClient = (options = {}) => {
    const client = createMatchSocket({
        matchId: "demo",
        getSince: () => 10,
        onEvent: vi.fn(),
        onStatus: vi.fn(),
        WebSocketImpl: MockWebSocket,
        ...options
    });

    clients.push(client);

    return client;
};

afterEach(() => {
    for (const client of clients) {
        client.stop();
    }

    clients.length = 0;
});

describe("Phase 18 - WebSocket service", () => {
    it("builds match WebSocket URL", () => {
        const url = new URL(
            buildWebSocketUrl("demo", 10)
        );

        expect(
            url.searchParams.get("matchId")
        ).toBe("demo");

        expect(
            url.searchParams.get("since")
        ).toBe("10");
    });

    it("encodes match identifiers safely", () => {
        const url = new URL(
            buildWebSocketUrl("test & match", 5)
        );

        expect(
            url.searchParams.get("matchId")
        ).toBe("test & match");
    });

    it("calculates exponential backoff", () => {
        expect(
            calculateReconnectDelay(0, () => 0.5)
        ).toBe(1000);

        expect(
            calculateReconnectDelay(1, () => 0.5)
        ).toBe(2000);

        expect(
            calculateReconnectDelay(2, () => 0.5)
        ).toBe(4000);
    });

    it("caps reconnect delay", () => {
        expect(
            calculateReconnectDelay(20, () => 1)
        ).toBeLessThanOrEqual(30000);
    });

    it("opens a WebSocket connection", () => {
        const client = createClient();

        client.start();

        expect(
            MockWebSocket.instances
        ).toHaveLength(1);
    });

    it("prevents duplicate connections", () => {
        const client = createClient();

        client.start();
        client.start();

        expect(
            MockWebSocket.instances
        ).toHaveLength(1);
    });

    it("reports synchronization on open", () => {
        const onStatus = vi.fn();

        const client = createClient({
            onStatus
        });

        client.start();

        MockWebSocket.instances[0].open();

        expect(onStatus)
            .toHaveBeenLastCalledWith(
                "synchronizing"
            );
    });

    it("forwards valid events", () => {
        const onEvent = vi.fn();

        const client = createClient({
            onEvent
        });

        client.start();

        const event = {
            type: "ball",
            matchId: "demo",
            seq: 11
        };

        MockWebSocket.instances[0]
            .receive(event);

        expect(onEvent)
            .toHaveBeenCalledWith(event);
    });

    it("ignores malformed JSON", () => {
        const onEvent = vi.fn();

        const client = createClient({
            onEvent
        });

        client.start();

        MockWebSocket.instances[0]
            .receiveRaw("invalid-json");

        expect(onEvent)
            .not.toHaveBeenCalled();
    });

    it("ignores events for other matches", () => {
        const onEvent = vi.fn();

        const client = createClient({
            onEvent
        });

        client.start();

        MockWebSocket.instances[0].receive({
            type: "ball",
            matchId: "another-match",
            seq: 11
        });

        expect(onEvent)
            .not.toHaveBeenCalled();
    });

    it("reconnects using the latest sequence", () => {
        vi.useFakeTimers();

        let latestSeq = 10;

        const client = createClient({
            getSince: () => latestSeq
        });

        client.start();

        latestSeq = 15;

        MockWebSocket.instances[0].close();

        vi.advanceTimersByTime(1500);

        expect(
            MockWebSocket.instances
        ).toHaveLength(2);

        const url = new URL(
            MockWebSocket.instances[1].url
        );

        expect(
            url.searchParams.get("since")
        ).toBe("15");
    });

    it("cancels reconnect when stopped", () => {
        vi.useFakeTimers();

        const client = createClient();

        client.start();

        MockWebSocket.instances[0].close();

        client.stop();

        vi.advanceTimersByTime(60000);

        expect(
            MockWebSocket.instances
        ).toHaveLength(1);
    });
});