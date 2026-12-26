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
    waitFor
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";

import PredictionPanel from
    "../features/predictions/components/PredictionPanel.jsx";

import useAuth from "../hooks/useAuth.js";

import * as predictionService from
    "../services/prediction.service.js";

vi.mock("../hooks/useAuth.js", () => ({
    default: vi.fn()
}));

vi.mock("../services/prediction.service.js", () => ({
    getMyPredictions: vi.fn(),
    submitPrediction: vi.fn()
}));

const fan = {
    id: "fan-1",
    name: "Cap",
    role: "fan"
};

const match = {
    matchId: "demo",
    status: "live",
    cycle: 1,
    currentInnings: 2,
    totalOvers: 20,

    innings: [
        {
            number: 2,
            legalBalls: 92,
            wickets: 3,
            completed: false
        }
    ]
};

const prediction = {
    id: "prediction-1",
    cycle: 1,
    innings: 2,
    over: 16,
    bucket: "6-10",
    status: "pending",
    points: 0
};

const renderPanel = (
    props = {}
) => render(
    <MemoryRouter>
        <PredictionPanel
            match={match}
            {...props}
        />
    </MemoryRouter>
);

const waitForReady = async () => {
    await screen.findByText(
        "No predictions submitted yet."
    );
};

const selectBucket = () => {
    fireEvent.click(
        screen.getByRole("button", {
            name: /6-10\s*medium scoring/i
        })
    );
};

describe("Phase 19 - Prediction panel", () => {

    beforeEach(() => {
        vi.resetAllMocks();

        useAuth.mockReturnValue({
            user: fan
        });

        predictionService.getMyPredictions
            .mockResolvedValue([]);

        predictionService.submitPrediction
            .mockResolvedValue(prediction);
    });

    it("renders prediction options", async () => {
        renderPanel();

        await waitForReady();

        expect(
            screen.getByRole("button", {
                name: /0-5\s*low scoring/i
            })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: /6-10\s*medium scoring/i
            })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: /11\+\s*high scoring/i
            })
        ).toBeInTheDocument();
    });

    it("requires guests to sign in", () => {
        useAuth.mockReturnValue({
            user: null
        });

        renderPanel();

        expect(
            screen.getByRole("link", {
                name: /sign in to predict/i
            })
        ).toHaveAttribute("href", "/login");

        expect(
            predictionService.getMyPredictions
        ).not.toHaveBeenCalled();
    });

    it("restricts admin predictions", () => {
        useAuth.mockReturnValue({
            user: {
                ...fan,
                role: "admin"
            }
        });

        renderPanel();

        expect(
            screen.getByText(
                /fan accounts only/i
            )
        ).toBeInTheDocument();
    });

    it("disables submit before bucket selection", async () => {
        renderPanel();

        await waitForReady();

        expect(
            screen.getByRole("button", {
                name: /submit prediction/i
            })
        ).toBeDisabled();
    });

    it("displays next eligible over", () => {
        renderPanel();

        expect(
            screen.getByText("Over 17")
        ).toBeInTheDocument();
    });

    it("submits correct prediction payload", async () => {
        predictionService.getMyPredictions
            .mockResolvedValueOnce([])
            .mockResolvedValue([prediction]);

        renderPanel();

        await waitForReady();

        selectBucket();

        fireEvent.click(
            screen.getByRole("button", {
                name: /submit prediction/i
            })
        );

        await waitFor(() => {
            expect(
                predictionService.submitPrediction
            ).toHaveBeenCalledWith(
                "demo",
                {
                    innings: 2,
                    over: 16,
                    bucket: "6-10"
                }
            );
        });

        expect(
            await screen.findByText(
                /prediction submitted: 6-10/i
            )
        ).toBeInTheDocument();
    });

    it("prevents duplicate predictions", async () => {
        predictionService.getMyPredictions
            .mockResolvedValue([prediction]);

        renderPanel();

        expect(
            await screen.findByText(
                /prediction submitted: 6-10/i
            )
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: /6-10\s*medium scoring/i
            })
        ).toBeDisabled();
    });

    it("handles locked over response", async () => {
        predictionService.submitPrediction
            .mockRejectedValue({
                response: {
                    status: 409,
                    data: {
                        message: "Over is locked"
                    }
                }
            });

        renderPanel();

        await waitForReady();

        selectBucket();

        fireEvent.click(
            screen.getByRole("button", {
                name: /submit prediction/i
            })
        );

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent("Over is locked");
    });

    it("displays earned points", async () => {
        predictionService.getMyPredictions
            .mockResolvedValue([
                {
                    ...prediction,
                    status: "settled",
                    points: 10,
                    actualRuns: 8
                }
            ]);

        renderPanel();

        expect(
            await screen.findByText("+10 pts")
        ).toBeInTheDocument();
    });

    it("closes predictions for completed matches", () => {
        renderPanel({
            match: {
                ...match,
                status: "completed"
            }
        });

        expect(
            screen.getByText(
                /predictions are currently closed/i
            )
        ).toBeInTheDocument();
    });
});
