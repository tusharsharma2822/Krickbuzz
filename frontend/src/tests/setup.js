import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";

import {
    afterEach,
    vi
} from "vitest";

export class MockWebSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;

    static instances = [];

    constructor(url) {
        this.url = url;

        this.readyState =
            MockWebSocket.CONNECTING;

        this.onopen = null;
        this.onmessage = null;
        this.onerror = null;
        this.onclose = null;

        MockWebSocket.instances.push(this);
    }

    open() {
        this.readyState =
            MockWebSocket.OPEN;

        this.onopen?.({});
    }

    receive(event) {
        this.onmessage?.({
            data: JSON.stringify(event)
        });
    }

    receiveRaw(data) {
        this.onmessage?.({ data });
    }

    fail() {
        this.onerror?.({});
    }

    close() {
        this.readyState =
            MockWebSocket.CLOSED;

        this.onclose?.({
            code: 1000
        });
    }
}

vi.stubGlobal(
    "WebSocket",
    MockWebSocket
);

afterEach(() => {
    cleanup();

    for (
        const socket of MockWebSocket.instances
    ) {
        socket.onclose = null;
        socket.close();
    }

    MockWebSocket.instances.length = 0;

    localStorage.clear();

    vi.useRealTimers();
});