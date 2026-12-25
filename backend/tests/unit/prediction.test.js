
import {
    describe,
    it,
    expect
} from "vitest";

import * as predictionUtils
    from "../../utils/prediction.js";

describe("Phase 8 - Prediction Utilities", () => {

    it("should classify 0 runs", () => {

        expect(
            predictionUtils.getBucket(0)
        ).toBe("0-5");
    });

    it("should classify 5 runs", () => {

        expect(
            predictionUtils.getBucket(5)
        ).toBe("0-5");
    });

    it("should classify 6 runs", () => {

        expect(
            predictionUtils.getBucket(6)
        ).toBe("6-10");
    });

    it("should classify 10 runs", () => {

        expect(
            predictionUtils.getBucket(10)
        ).toBe("6-10");
    });

    it("should classify 11 runs", () => {

        expect(
            predictionUtils.getBucket(11)
        ).toBe("11+");
    });

    it("should reject invalid runs", () => {

        expect(() =>

            predictionUtils.getBucket(-1)

        ).toThrow();
    });

    it("should award 10 points for correct prediction", () => {

        expect(

            predictionUtils.calculatePoints(
                "6-10",
                "6-10"
            )

        ).toBe(10);
    });

    it("should award 3 points for adjacent prediction", () => {

        expect(

            predictionUtils.calculatePoints(
                "0-5",
                "6-10"
            )

        ).toBe(3);
    });

    it("should award 3 points for reverse adjacent prediction", () => {

        expect(

            predictionUtils.calculatePoints(
                "11+",
                "6-10"
            )

        ).toBe(3);
    });

    it("should award zero for non-adjacent prediction", () => {

        expect(

            predictionUtils.calculatePoints(
                "0-5",
                "11+"
            )

        ).toBe(0);
    });

    it("should include extras in over runs", () => {

        const balls = [

            { runs: 4, extraRuns: 0 },

            { runs: 0, extraRuns: 1 },

            { runs: 6, extraRuns: 1 },

            { runs: 1, extraRuns: 0 }
        ];

        expect(

            predictionUtils.calculateOverRuns(
                balls
            )

        ).toBe(13);
    });

    it("should reject invalid buckets", () => {

        expect(() =>

            predictionUtils.calculatePoints(
                "invalid",
                "0-5"
            )

        ).toThrow();
    });
});
