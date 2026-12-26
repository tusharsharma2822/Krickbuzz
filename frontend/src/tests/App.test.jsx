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
    waitFor,
    fireEvent,
    within
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";

import App from "../App.jsx";

import {
    AuthProvider
} from "../context/AuthContext.jsx";

import * as matchService from "../services/match.service.js";

vi.mock("../services/match.service.js", () => ({
    getMatches: vi.fn(),
    getMatchById: vi.fn(),
    getMatchBalls: vi.fn()
}));


vi.mock("../services/chat.service.js", () => ({
    getChatMessages: vi.fn(async () => []),
    sendChatMessage: vi.fn()
}));

const mockMatch = {
    matchId: "demo",
    title: "India vs Australia",

    teamA: {
        name: "India",
        shortName: "IND"
    },

    teamB: {
        name: "Australia",
        shortName: "AUS"
    },

    venue: "Demo Stadium",
    format: "T20",
    status: "live",

    totalOvers: 20,
    currentInnings: 2,

    target: 187,
    cycle: 1,
    lastSeq: 2,

    isDemo: true,
    result: null,

    innings: [
        {
            number: 1,
            battingTeam: "IND",
            bowlingTeam: "AUS",
            runs: 186,
            wickets: 5,
            legalBalls: 120,
            overs: "20.0",
            runRate: 9.30,
            completed: true
        },
        {
            number: 2,
            battingTeam: "AUS",
            bowlingTeam: "IND",
            runs: 142,
            wickets: 3,
            legalBalls: 92,
            overs: "15.2",
            runRate: 9.26,
            requiredRunRate: 9.64,
            completed: false
        }
    ]
};

const mockBalls = [
    {
        type: "ball",
        matchId: "demo",
        seq: 1,
        cycle: 1,
        innings: 2,
        over: 15,
        ball: 1,
        batter: "Travis Head",
        bowler: "Jasprit Bumrah",
        runs: 1,
        extraRuns: 0,
        extraType: "none",
        isLegal: true,
        isWicket: false,
        totalRuns: 138,
        totalWickets: 3,
        legalBalls: 91,
        commentary: "A single added to the total."
    },
    {
        type: "ball",
        matchId: "demo",
        seq: 2,
        cycle: 1,
        innings: 2,
        over: 15,
        ball: 2,
        batter: "Glenn Maxwell",
        bowler: "Jasprit Bumrah",
        runs: 4,
        extraRuns: 0,
        extraType: "none",
        isLegal: true,
        isWicket: false,
        totalRuns: 142,
        totalWickets: 3,
        legalBalls: 92,
        commentary: "FOUR! A boundary for Australia."
    }
];

const renderApp = (path = "/") => {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <AuthProvider>
                <App />
            </AuthProvider>
        </MemoryRouter>
    );
};

const waitForMatch = async () => {
    await screen.findByRole("heading", {
        name: "India vs Australia"
    });
};

const getScoreboard = () => {
    return screen.getByRole("heading", {
        name: "India vs Australia"
    }).closest("section");
};

describe("Phase 17 - Live Cricket UI", () => {

    beforeEach(() => {
        vi.resetAllMocks();

        localStorage.clear();

        matchService.getMatches
            .mockResolvedValue([mockMatch]);

        matchService.getMatchById
            .mockResolvedValue(mockMatch);

        matchService.getMatchBalls
            .mockResolvedValue(mockBalls);
    });

    // Test 1
    it("renders main navigation", async () => {
        renderApp();

        await waitForMatch();

        const navigation = screen.getAllByRole(
            "navigation"
        );

        expect(navigation.length)
            .toBeGreaterThanOrEqual(1);
    });

    // Test 2
    it("renders mobile navigation", async () => {
        renderApp();

        await waitForMatch();

        const navigation = screen.getAllByRole(
            "navigation"
        );

        expect(navigation.length)
            .toBeGreaterThanOrEqual(2);
    });

    // Test 3
    it("renders match title", async () => {
        renderApp();

        expect(
            await screen.findByRole("heading", {
                name: "India vs Australia"
            })
        ).toBeInTheDocument();
    });

    // Test 4
    it("renders live match status", async () => {
        renderApp();

        await waitForMatch();

        expect(
            screen.getAllByText(/^\u25CF?\s*LIVE$/i)
                .length
        ).toBeGreaterThan(0);
    });

    // Test 5 - FIXED
    it("renders both team scores", async () => {
        renderApp();

        await waitForMatch();

        const scoreboard = getScoreboard();

        expect(scoreboard)
            .toBeInTheDocument();

        expect(
            within(scoreboard).getByText("186/5")
        ).toBeInTheDocument();

        expect(
            within(scoreboard).getByText("142/3")
        ).toBeInTheDocument();
    });

    // Test 6
    it("renders correct chase information", async () => {
        renderApp();

        await waitForMatch();

        expect(
            screen.getByText(
                /Australia need 45 runs in 28 balls/i
            )
        ).toBeInTheDocument();

        expect(
            screen.getByText("9.26")
        ).toBeInTheDocument();

        expect(
            screen.getByText("9.64")
        ).toBeInTheDocument();
    });

    // Test 7
    it("renders commentary section", async () => {
        renderApp();

        await waitForMatch();

        expect(
            screen.getByRole("heading", {
                name: /ball-by-ball commentary/i
            })
        ).toBeInTheDocument();

        expect(
            screen.getByText(
                "FOUR! A boundary for Australia."
            )
        ).toBeInTheDocument();

        expect(
            screen.getByText(
                "A single added to the total."
            )
        ).toBeInTheDocument();
    });

    // Test 8
    it("renders prediction options", async () => {
        renderApp();

        await waitForMatch();

        expect(
            screen.getAllByText(/0-5/).length
        ).toBeGreaterThan(0);

        expect(
            screen.getAllByText(/6-10/).length
        ).toBeGreaterThan(0);

        expect(
            screen.getAllByText(/11\+/).length
        ).toBeGreaterThan(0);
    });

    // Test 9
    it("renders leaderboard section", async () => {
        renderApp();

        await waitForMatch();

        expect(
            screen.getAllByRole("heading", {
                name: /leaderboard/i
            }).length
        ).toBeGreaterThan(0);
    });

    // Test 10
    it("renders Ask the Match section", async () => {
        renderApp();

        await waitForMatch();

        expect(
            screen.getAllByRole("heading", {
                name: /ask the match/i
            }).length
        ).toBeGreaterThan(0);
    });

    // Test 11
    it("renders fan chat section", async () => {
        renderApp();

        await waitForMatch();

        expect(
            screen.getAllByRole("heading", {
                name: /fan chat/i
            }).length
        ).toBeGreaterThan(0);
    });

    // Test 12
    it("renders loading state", () => {
        matchService.getMatchById
            .mockImplementation(
                () => new Promise(() => {})
            );

        renderApp();

        expect(
            screen.getByText(
                /loading live match/i
            )
        ).toBeInTheDocument();
    });

    // Test 13
    it("renders API error state", async () => {
        matchService.getMatchById
            .mockRejectedValue(
                new Error("Network error")
            );

        renderApp();

        expect(
            await screen.findByText(
                /unable to connect to the server/i
            )
        ).toBeInTheDocument();
    });

    // Test 14
    it("allows retry after API failure", async () => {
        matchService.getMatchById
            .mockRejectedValueOnce(
                new Error("Network error")
            )
            .mockResolvedValue(mockMatch);

        renderApp();

        const retryButton =
            await screen.findByRole("button", {
                name: /retry|try again/i
            });

        fireEvent.click(retryButton);

        await waitForMatch();

        expect(
            matchService.getMatchById
        ).toHaveBeenCalledTimes(2);
    });

    // Test 15 - FIXED
    it("allows manual match refresh", async () => {
        renderApp();

        await waitForMatch();

        const updatedMatch = {
            ...mockMatch,
            lastSeq: 3,

            innings: [
                mockMatch.innings[0],
                {
                    ...mockMatch.innings[1],
                    runs: 148,
                    legalBalls: 93,
                    overs: "15.3"
                }
            ]
        };

        matchService.getMatchById
            .mockResolvedValue(updatedMatch);

        matchService.getMatchBalls
            .mockResolvedValue([
                {
                    ...mockBalls[1],
                    seq: 3,
                    ball: 3,
                    runs: 6,
                    totalRuns: 148,
                    legalBalls: 93,
                    commentary: "SIX!"
                }
            ]);

        fireEvent.click(
            screen.getByRole("button", {
                name: /refresh match/i
            })
        );

        await waitFor(() => {
            const scoreboard = getScoreboard();

            expect(scoreboard)
                .toBeInTheDocument();

            expect(
                within(scoreboard).getByText("148/3")
            ).toBeInTheDocument();

            expect(
                within(scoreboard).queryByText("142/3")
            ).not.toBeInTheDocument();
        });

        expect(
            matchService.getMatchBalls
        ).toHaveBeenLastCalledWith(
            "demo",
            2,
            expect.any(AbortSignal)
        );
    });

    // Test 16
    it("navigates to predictions page", async () => {
        renderApp();

        await waitForMatch();

        const navigation = screen.getAllByRole(
            "navigation"
        )[0];

        const predictionLink = within(navigation)
            .getByRole("link", {
                name: /predict/i
            });

        fireEvent.click(predictionLink);

        await waitFor(() => {
            expect(
                screen.getAllByRole("heading", {
                    name: /predict/i
                }).length
            ).toBeGreaterThan(0);
        });
    });

    // Test 17
    it("navigates to login page", async () => {
        renderApp();

        await waitForMatch();

        const loginLink = screen.getAllByRole(
            "link",
            {
                name: /login|log in|sign in/i
            }
        )[0];

        fireEvent.click(loginLink);

        expect(
            await screen.findByRole("heading", {
                name: /welcome back/i
            })
        ).toBeInTheDocument();
    });

    // Test 18
    it("renders unknown route page", async () => {
        renderApp("/unknown-route");

        expect(
            await screen.findByText(
                /page not found/i
            )
        ).toBeInTheDocument();
    });
});

