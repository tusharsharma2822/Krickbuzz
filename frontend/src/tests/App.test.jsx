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
    within
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import {AuthProvider} from "../context/AuthContext.jsx";

import App from "../App.jsx";

import * as matchService from "../services/match.service.js";

vi.mock("../services/match.service.js", () => ({
    getMatch: vi.fn()
}));

const mockMatch = {
    matchId: "demo",
    title: "India vs Australia",
    format: "T20",
    status: "live",
    venue: "Demo Stadium",
    isDemo: true,
    totalOvers: 20,
    currentInnings: 2,
    target: 187,

    teamA: {
        name: "India",
        shortName: "IND"
    },

    teamB: {
        name: "Australia",
        shortName: "AUS"
    },

    innings: [
        {
            number: 1,
            battingTeam: "IND",
            runs: 186,
            wickets: 5,
            legalBalls: 120,
            overs: "20.0",
            runRate: 9.3
        },
        {
            number: 2,
            battingTeam: "AUS",
            runs: 142,
            wickets: 3,
            legalBalls: 92,
            overs: "15.2",
            runRate: 9.26
        }
    ],

    lastSeq: 212
};

const renderApp = (path = "/") => {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <AuthProvider>
                <App />
            </AuthProvider>
        </MemoryRouter>
    );
};

describe("Phase 15 - Responsive Cricket UI", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        matchService.getMatch.mockResolvedValue(
            mockMatch
        );
    });

    it("renders main navigation", async () => {
        renderApp();

        expect(
            screen.getByRole("navigation", {
                name: "Main navigation"
            })
        ).toBeInTheDocument();

        await screen.findByText("India vs Australia");
    });

    it("renders mobile navigation", async () => {
        renderApp();

        expect(
            screen.getByRole("navigation", {
                name: "Mobile navigation"
            })
        ).toBeInTheDocument();

        await screen.findByText("India vs Australia");
    });

    it("renders match title", async () => {
        renderApp();

        expect(
            await screen.findByText("India vs Australia")
        ).toBeInTheDocument();
    });

    it("renders live match status", async () => {
        renderApp();

        await screen.findByText("India vs Australia");

        expect(
            screen.getByText("LIVE", {
                selector: "span.flex"
            })
        ).toBeInTheDocument();
    });

    it("renders both team scores", async () => {
        renderApp();

        expect(
            await screen.findByText("186/5")
        ).toBeInTheDocument();

        expect(
            screen.getByText("142/3")
        ).toBeInTheDocument();
    });

    it("renders correct chase information", async () => {
        renderApp();

        expect(
            await screen.findByText(
                "AUS need 45 runs in 28 balls"
            )
        ).toBeInTheDocument();
    });

    it("renders commentary section", async () => {
        renderApp();

        expect(
            screen.getByRole("heading", {
                name: "Ball-by-ball commentary"
            })
        ).toBeInTheDocument();

        await screen.findByText("India vs Australia");
    });

    it("renders prediction options", async () => {
        renderApp();

        expect(
            screen.getByRole("button", {
                name: "0-5"
            })
        ).toBeDisabled();

        expect(
            screen.getByRole("button", {
                name: "6-10"
            })
        ).toBeDisabled();

        expect(
            screen.getByRole("button", {
                name: "11+"
            })
        ).toBeDisabled();

        await screen.findByText("India vs Australia");
    });

    it("renders leaderboard section", async () => {
        renderApp();

        expect(
            screen.getByRole("heading", {
                name: "Leaderboard"
            })
        ).toBeInTheDocument();

        await screen.findByText("India vs Australia");
    });

    it("renders Ask the Match section", async () => {
        renderApp();

        expect(
            screen.getByRole("heading", {
                name: "Ask the Match"
            })
        ).toBeInTheDocument();

        await screen.findByText("India vs Australia");
    });

    it("renders fan chat section", async () => {
        renderApp();

        expect(
            screen.getByRole("heading", {
                name: "Live fan chat"
            })
        ).toBeInTheDocument();

        await screen.findByText("India vs Australia");
    });

    it("renders loading state", () => {
        matchService.getMatch.mockReturnValue(
            new Promise(() => {})
        );

        renderApp();

        expect(
            screen.getByText("Loading live match...")
        ).toBeInTheDocument();
    });

    it("renders API error state", async () => {
        matchService.getMatch.mockRejectedValue(
            new Error("Network error")
        );

        renderApp();

        expect(
            await screen.findByRole("alert")
        ).toBeInTheDocument();
    });

    it("allows retry after API failure", async () => {
        matchService.getMatch
            .mockRejectedValueOnce(
                new Error("Network error")
            )
            .mockResolvedValueOnce(mockMatch);

        renderApp();

        await screen.findByRole("alert");

        await userEvent.click(
            screen.getByRole("button", {
                name: "Try Again"
            })
        );

        expect(
            await screen.findByText("India vs Australia")
        ).toBeInTheDocument();
    });

    it("allows manual match refresh", async () => {
        renderApp();

        await screen.findByText("India vs Australia");

        await userEvent.click(
            screen.getByRole("button", {
                name: "Refresh"
            })
        );

        await screen.findByText("India vs Australia");

        expect(
            matchService.getMatch
        ).toHaveBeenCalledTimes(2);
    });

    it("navigates to predictions page", async () => {
        renderApp();

        await screen.findByText("India vs Australia");

        const navigation = screen.getByRole(
            "navigation",
            { name: "Main navigation" }
        );

        await userEvent.click(
            within(navigation).getByRole("link", {
                name: "Predictions"
            })
        );

        expect(
            screen.getByRole("heading", {
                name: "Predict the next over"
            })
        ).toBeInTheDocument();

        expect(
            screen.queryByText("India vs Australia")
        ).not.toBeInTheDocument();
    });

    it("navigates to login page", async () => {
        renderApp();

        await screen.findByText("India vs Australia");

        await userEvent.click(
            screen.getByRole("link", {
                name: "Sign in"
            })
        );

        expect(
            screen.getByRole("heading", {
               name: "Welcome back"
            })
        ).toBeInTheDocument();
    });

    it("renders unknown route page", () => {
        renderApp("/unknown");

        expect(
            screen.getByText("404")
        ).toBeInTheDocument();
    });
});