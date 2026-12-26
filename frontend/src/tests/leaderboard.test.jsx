import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    render,
    screen,
    fireEvent,
    waitFor,
    act
} from "@testing-library/react";

import LeaderboardPanel from
    "../features/leaderboard/components/LeaderBoardPanel.jsx";

import useAuth from "../hooks/useAuth.js";

import * as leaderboardService from
    "../services/leaderboard.service.js";

vi.mock("../hooks/useAuth.js", () => ({
    default: vi.fn()
}));

vi.mock("../services/leaderboard.service.js", () => ({
    getLeaderboard: vi.fn()
}));

const mockLeaderboard = [
    {
        rank: 1,
        userId: "fan-1",
        name: "CaptainCap",
        points: 100,
        totalPredictions: 10,
        correctPredictions: 10
    },
    {
        rank: 2,
        userId: "fan-2",
        name: "CricketKing",
        points: 70,
        totalPredictions: 10,
        correctPredictions: 7
    }
];

describe("Phase 19 - Leaderboard", () => {

    beforeEach(() => {
        vi.resetAllMocks();

        useAuth.mockReturnValue({
            user: null
        });

        leaderboardService.getLeaderboard
            .mockResolvedValue(mockLeaderboard);
    });

    it("renders leaderboard heading", () => {
        render(
            <LeaderboardPanel matchId="demo"/>
        );

        expect(
            screen.getByRole("heading", {
                name: "Leaderboard"
            })
        ).toBeInTheDocument();
    });

    it("renders backend rankings", async () => {
        render(
            <LeaderboardPanel matchId="demo"/>
        );

        expect(
            await screen.findByText("CaptainCap")
        ).toBeInTheDocument();

        expect(
            screen.getByText("CricketKing")
        ).toBeInTheDocument();

        expect(
            screen.getByText("100")
        ).toBeInTheDocument();
    });

    it("highlights authenticated fan", async () => {
        useAuth.mockReturnValue({
            user: {
                id: "fan-1",
                role: "fan"
            }
        });

        render(
            <LeaderboardPanel matchId="demo"/>
        );

        expect(
            await screen.findByText("(You)")
        ).toBeInTheDocument();
    });

    it("renders empty leaderboard", async () => {
        leaderboardService.getLeaderboard
            .mockResolvedValue([]);

        render(
            <LeaderboardPanel matchId="demo"/>
        );

        expect(
            await screen.findByText(
                "No rankings yet"
            )
        ).toBeInTheDocument();
    });

    it("renders API error state", async () => {
        leaderboardService.getLeaderboard
            .mockRejectedValue(
                new Error("Network error")
            );

        render(
            <LeaderboardPanel matchId="demo"/>
        );

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent(
            "Unable to connect to the server."
        );
    });

    it("allows retry after API failure", async () => {
        leaderboardService.getLeaderboard
            .mockRejectedValueOnce(
                new Error("Network error")
            )
            .mockResolvedValue(mockLeaderboard);

        render(
            <LeaderboardPanel matchId="demo"/>
        );

        fireEvent.click(
            await screen.findByRole("button", {
                name: "Retry"
            })
        );

        expect(
            await screen.findByText("CaptainCap")
        ).toBeInTheDocument();
    });

    it("updates rankings from WebSocket event", async () => {
        let listener;

        const subscribe = vi.fn(callback => {
            listener = callback;

            return vi.fn();
        });

        render(
            <LeaderboardPanel
                matchId="demo"
                subscribe={subscribe}
            />
        );

        await screen.findByText("CaptainCap");

        act(() => {
            listener({
                type: "leaderboard",
                matchId: "demo",

                leaderboard: [
                    {
                        ...mockLeaderboard[0],
                        points: 110
                    }
                ]
            });
        });

        expect(
            screen.getByText("110")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("100")
        ).not.toBeInTheDocument();
    });

    it("unsubscribes on unmount", async () => {
        const unsubscribe = vi.fn();

        const subscribe = vi.fn(
            () => unsubscribe
        );

        const { unmount } = render(
            <LeaderboardPanel
                matchId="demo"
                subscribe={subscribe}
            />
        );

        await waitFor(() => {
            expect(subscribe)
                .toHaveBeenCalled();
        });

        unmount();

        expect(unsubscribe)
            .toHaveBeenCalledTimes(1);
    });
});