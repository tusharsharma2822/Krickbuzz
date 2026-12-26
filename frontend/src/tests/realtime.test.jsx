import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    renderHook,
    waitFor,
    act
} from "@testing-library/react";

import {
    MockWebSocket
} from "./setup.js";

import useLiveMatch from "../hooks/useLiveMatch.js";

import * as matchService from "../services/match.service.js";

vi.mock("../services/match.service.js", () => ({
    getMatchById: vi.fn(),
    getMatchBalls: vi.fn()
}));

const mockMatch = {
    matchId: "demo",
    cycle: 1,
    lastSeq: 2,
    currentInnings: 2,
    totalOvers: 20,
    target: 187,
    status: "live",

    innings: [
        {
            number: 1,
            runs: 186,
            wickets: 5,
            legalBalls: 120
        },
        {
            number: 2,
            runs: 142,
            wickets: 3,
            legalBalls: 92
        }
    ]
};

const mockBalls = [
    {
        seq: 1,
        cycle: 1,
        innings: 2
    },
    {
        seq: 2,
        cycle: 1,
        innings: 2,
        commentary: null
    }
];

const liveBall = {
    type: "ball",
    matchId: "demo",
    seq: 3,
    cycle: 1,
    innings: 2,
    over: 15,
    ball: 3,
    runs: 6,
    extraRuns: 0,
    extraType: "none",
    isLegal: true,
    isWicket: false,
    totalRuns: 148,
    totalWickets: 3,
    legalBalls: 93,
    commentary: null
};

const initialize = async () => {
    const hook = renderHook(
        () => useLiveMatch("demo")
    );

    await waitFor(() => {
        expect(
            MockWebSocket.instances
        ).toHaveLength(1);
    });

    return {
        ...hook,
        socket: MockWebSocket.instances[0]
    };
};

const handshake = (
    socket,
    latestSeq = 2
) => {
    act(() => {
        socket.open();

        socket.receive({
            type: "connected",
            matchId: "demo",
            latestSeq
        });
    });
};

describe("Phase 18 - Real-time integration", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        matchService.getMatchById
            .mockResolvedValue(mockMatch);

        matchService.getMatchBalls
            .mockResolvedValue(mockBalls);
    });

    it("connects after loading REST snapshot", async () => {
        const { socket } = await initialize();

        const url = new URL(socket.url);

        expect(
            url.searchParams.get("since")
        ).toBe("2");
    });

    it("reports connected after synchronization", async () => {
        const {
            result,
            socket
        } = await initialize();

        handshake(socket);

        expect(
            result.current.connectionStatus
        ).toBe("connected");
    });

    it("updates score from live ball", async () => {
        const {
            result,
            socket
        } = await initialize();

        handshake(socket);

        act(() => {
            socket.receive(liveBall);
        });

        expect(
            result.current.match.innings[1].runs
        ).toBe(148);

        expect(
            result.current.match.lastSeq
        ).toBe(3);
    });

    it("appends live delivery to history", async () => {
        const {
            result,
            socket
        } = await initialize();

        handshake(socket);

        act(() => {
            socket.receive(liveBall);
        });

        expect(
            result.current.balls
        ).toHaveLength(3);
    });

    it("ignores duplicate live deliveries", async () => {
        const {
            result,
            socket
        } = await initialize();

        handshake(socket);

        act(() => {
            socket.receive(liveBall);
            socket.receive(liveBall);
        });

        expect(
            result.current.balls
        ).toHaveLength(3);
    });

    it("updates delayed AI commentary", async () => {
        const {
            result,
            socket
        } = await initialize();

        handshake(socket);

        act(() => {
            socket.receive({
                type: "commentary",
                matchId: "demo",
                seq: 2,
                commentary: "FOUR!",
                source: "ai"
            });
        });

        expect(
            result.current.balls.find(
                ball => ball.seq === 2
            ).commentary
        ).toBe("FOUR!");
    });

    it("detects sequence gaps and reconnects", async () => {
        const {
            result,
            socket
        } = await initialize();

        handshake(socket);

        act(() => {
            socket.receive({
                ...liveBall,
                seq: 5
            });
        });

        expect(
            result.current.connectionStatus
        ).toBe("reconnecting");

        expect(
            result.current.match.lastSeq
        ).toBe(2);
    });

    it("remains synchronizing until replay completes", async () => {
        const {
            result,
            socket
        } = await initialize();

        handshake(socket, 4);

        expect(
            result.current.connectionStatus
        ).toBe("synchronizing");

        act(() => {
            socket.receive(liveBall);
        });

        expect(
            result.current.connectionStatus
        ).toBe("synchronizing");

        act(() => {
            socket.receive({
                ...liveBall,
                seq: 4,
                totalRuns: 149,
                legalBalls: 94
            });
        });

        expect(
            result.current.connectionStatus
        ).toBe("connected");

        expect(
            result.current.match.lastSeq
        ).toBe(4);
    });

    it("publishes events to feature subscribers", async () => {
        const {
            result,
            socket
        } = await initialize();

        const listener = vi.fn();

        const unsubscribe =
            result.current.subscribe(listener);

        const event = {
            type: "leaderboard",
            matchId: "demo",
            leaderboard: []
        };

        act(() => {
            socket.receive(event);
        });

        expect(listener)
            .toHaveBeenCalledWith(event);

        unsubscribe();

        act(() => {
            socket.receive(event);
        });

        expect(listener)
            .toHaveBeenCalledTimes(1);
    });

    it("closes connection on unmount", async () => {
        const {
            socket,
            unmount
        } = await initialize();

        unmount();

        expect(socket.readyState)
            .toBe(MockWebSocket.CLOSED);
    });
}); 