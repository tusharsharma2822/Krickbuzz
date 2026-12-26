import {
    describe,
    it,
    expect
} from "vitest";

import {
    getPredictionTarget,
    findExistingPrediction,
    calculateTotalPoints,
    isValidBucket,
    getPredictionError
} from "../utils/prediction.js";

const createMatch = (
    legalBalls = 92
) => ({
    matchId: "demo",
    status: "live",
    cycle: 1,
    currentInnings: 2,
    totalOvers: 20,

    innings: [
        {
            number: 2,
            runs: 142,
            wickets: 3,
            legalBalls,
            completed: false
        }
    ]
});

describe("Phase 19 - Prediction utilities", () => {

    it("selects next over when current over started", () => {
        expect(
            getPredictionTarget(createMatch(92))
        ).toEqual({
            cycle: 1,
            innings: 2,
            over: 16
        });
    });

    it("selects current over before first delivery", () => {
        expect(
            getPredictionTarget(createMatch(90))
                .over
        ).toBe(15);
    });

    it("detects over started by illegal delivery", () => {
        const target = getPredictionTarget(
            createMatch(90),
            [
                {
                    cycle: 1,
                    innings: 2,
                    over: 15,
                    isLegal: false
                }
            ]
        );

        expect(target.over).toBe(16);
    });

    it("returns null for completed match", () => {
        expect(
            getPredictionTarget({
                ...createMatch(),
                status: "completed"
            })
        ).toBeNull();
    });

    it("returns null after final over starts", () => {
        expect(
            getPredictionTarget(createMatch(115))
        ).toBeNull();
    });

    it("returns null for missing match", () => {
        expect(
            getPredictionTarget(null)
        ).toBeNull();
    });

    it("finds existing prediction", () => {
        const target = {
            cycle: 1,
            innings: 2,
            over: 16
        };

        const prediction = {
            ...target,
            bucket: "6-10"
        };

        expect(
            findExistingPrediction(
                [prediction],
                target
            )
        ).toEqual(prediction);
    });

    it("does not confuse different demo cycles", () => {
        expect(
            findExistingPrediction(
                [
                    {
                        cycle: 1,
                        innings: 2,
                        over: 16
                    }
                ],
                {
                    cycle: 2,
                    innings: 2,
                    over: 16
                }
            )
        ).toBeNull();
    });

    it("calculates settled points only", () => {
        expect(
            calculateTotalPoints([
                {
                    status: "settled",
                    points: 10
                },
                {
                    status: "settled",
                    points: 3
                },
                {
                    status: "pending",
                    points: 10
                }
            ])
        ).toBe(13);
    });

    it("accepts supported prediction buckets", () => {
        expect(isValidBucket("0-5")).toBe(true);
        expect(isValidBucket("6-10")).toBe(true);
        expect(isValidBucket("11+")).toBe(true);
    });

    it("rejects unsupported buckets", () => {
        expect(isValidBucket("20+")).toBe(false);
        expect(isValidBucket(null)).toBe(false);
    });

    it("handles locked prediction errors", () => {
        expect(
            getPredictionError({
                response: {
                    status: 409,
                    data: {
                        message: "Over is locked"
                    }
                }
            })
        ).toBe("Over is locked");
    });
});