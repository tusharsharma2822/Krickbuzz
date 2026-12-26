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

import useLiveMatch from "../hooks/useLiveMatch.js";

import * as matchService from "../services/match.service.js";

vi.mock("../services/match.service.js", () => ({
    getMatchById: vi.fn(),
    getMatchBalls: vi.fn()
}));

const mockMatch = {
    matchId: "demo",
    title: "India vs Australia",
    lastSeq: 2,
    cycle: 1
};

const mockBalls = [
    { seq: 1, runs: 0 },
    { seq: 2, runs: 4 }
];

describe("Phase 17 - Live match hook", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        matchService.getMatchById
            .mockResolvedValue(mockMatch);

        matchService.getMatchBalls
            .mockResolvedValue(mockBalls);
    });

    it("loads match data", async () => {
        const { result } = renderHook(
            () => useLiveMatch("demo")
        );

        await waitFor(() => {
            expect(result.current.loading)
                .toBe(false);
        });

        expect(result.current.match)
            .toEqual(mockMatch);
    });

    it("loads ball history", async () => {
        const { result } = renderHook(
            () => useLiveMatch("demo")
        );

        await waitFor(() => {
            expect(result.current.balls)
                .toHaveLength(2);
        });
    });

    it("requests initial history from zero", async () => {
        renderHook(() => useLiveMatch("demo"));

        await waitFor(() => {
            expect(
                matchService.getMatchBalls
            ).toHaveBeenCalledWith(
                "demo",
                0,
                expect.any(AbortSignal)
            );
        });
    });

    it("handles API errors", async () => {
        matchService.getMatchById
            .mockRejectedValue(
                new Error("Network error")
            );

        const { result } = renderHook(
            () => useLiveMatch("demo")
        );

        await waitFor(() => {
            expect(result.current.error)
                .toBeTruthy();
        });
    });

    it("retries failed requests", async () => {
        matchService.getMatchById
            .mockRejectedValueOnce(
                new Error("Network error")
            );

        const { result } = renderHook(
            () => useLiveMatch("demo")
        );

        await waitFor(() => {
            expect(result.current.error)
                .toBeTruthy();
        });

        act(() => {
            result.current.retry();
        });

        await waitFor(() => {
            expect(result.current.match)
                .toEqual(mockMatch);
        });

        expect(result.current.error).toBe("");
    });

    it("fetches incremental deliveries", async () => {
        const { result } = renderHook(
            () => useLiveMatch("demo")
        );

        await waitFor(() => {
            expect(result.current.balls)
                .toHaveLength(2);
        });

        matchService.getMatchById
            .mockResolvedValue({
                ...mockMatch,
                lastSeq: 3
            });

        matchService.getMatchBalls
            .mockResolvedValue([
                { seq: 3, runs: 6 }
            ]);

        act(() => {
            result.current.refresh();
        });

        await waitFor(() => {
            expect(result.current.balls)
                .toHaveLength(3);
        });

        expect(
            matchService.getMatchBalls
        ).toHaveBeenLastCalledWith(
            "demo",
            2,
            expect.any(AbortSignal)
        );
    });

    it("prevents duplicate deliveries", async () => {
        const { result } = renderHook(
            () => useLiveMatch("demo")
        );

        await waitFor(() => {
            expect(result.current.balls)
                .toHaveLength(2);
        });

        act(() => {
            result.current.refresh();
        });

        await waitFor(() => {
            expect(result.current.refreshing)
                .toBe(false);
        });

        expect(result.current.balls)
            .toHaveLength(2);
    });

    it("preserves previous data on refresh failure", async () => {
        const { result } = renderHook(
            () => useLiveMatch("demo")
        );

        await waitFor(() => {
            expect(result.current.match)
                .toEqual(mockMatch);
        });

        matchService.getMatchById
            .mockRejectedValue(
                new Error("Network error")
            );

        act(() => {
            result.current.refresh();
        });

        await waitFor(() => {
            expect(result.current.error)
                .toBeTruthy();
        });

        expect(result.current.match)
            .toEqual(mockMatch);

        expect(result.current.balls)
            .toHaveLength(2);
    });
});