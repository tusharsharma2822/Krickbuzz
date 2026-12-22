import {
    describe,
    it,
    expect
} from "vitest";

import * as scoring from "../../utils/scoring.js";

const createInnings = () => ({

    number: 1,

    battingTeam: "IND",

    bowlingTeam: "AUS",

    runs: 0,

    wickets: 0,

    legalBalls: 0,

    extras: 0,

    completed: false
});

describe("Phase 5 - Cricket Scoring Engine", () => {

    it("should calculate overs correctly", () => {

        expect(
            scoring.formatOvers(17)
        ).toBe("2.5");

    });

    it("should complete an over after six balls", () => {

        expect(
            scoring.formatOvers(6)
        ).toBe("1.0");

    });

    it("should calculate run rate", () => {

        expect(
            scoring.calculateRunRate(30, 24)
        ).toBe(7.5);

    });

    it("should return zero run rate initially", () => {

        expect(
            scoring.calculateRunRate(0, 0)
        ).toBe(0);

    });

    it("should calculate required run rate", () => {

        expect(
            scoring.calculateRequiredRunRate(
                151,
                100,
                90,
                20
            )
        ).toBe(10.2);

    });

    it("should process a dot ball", () => {

        const result = scoring.applyDelivery(
            createInnings(),
            { runs: 0 }
        );

        expect(result.innings.runs).toBe(0);
        expect(result.innings.legalBalls).toBe(1);

    });

    it("should process a single", () => {

        const result = scoring.applyDelivery(
            createInnings(),
            { runs: 1 }
        );

        expect(result.innings.runs).toBe(1);
        expect(result.innings.legalBalls).toBe(1);

    });

    it("should process a boundary", () => {

        const result = scoring.applyDelivery(
            createInnings(),
            { runs: 4 }
        );

        expect(result.innings.runs).toBe(4);
        expect(result.innings.legalBalls).toBe(1);

    });

    it("should process a six", () => {

        const result = scoring.applyDelivery(
            createInnings(),
            { runs: 6 }
        );

        expect(result.innings.runs).toBe(6);

    });

    it("should process a wicket", () => {

        const result = scoring.applyDelivery(
            createInnings(),
            {
                runs: 0,
                isWicket: true
            }
        );

        expect(result.innings.wickets).toBe(1);
        expect(result.innings.legalBalls).toBe(1);

    });

    it("should not count wide as a legal ball", () => {

        const result = scoring.applyDelivery(
            createInnings(),
            {
                runs: 0,
                extraRuns: 1,
                extraType: "wide"
            }
        );

        expect(result.innings.runs).toBe(1);
        expect(result.innings.extras).toBe(1);
        expect(result.innings.legalBalls).toBe(0);

    });

    it("should not count no-ball as a legal ball", () => {

        const result = scoring.applyDelivery(
            createInnings(),
            {
                runs: 4,
                extraRuns: 1,
                extraType: "no-ball"
            }
        );

        expect(result.innings.runs).toBe(5);
        expect(result.innings.extras).toBe(1);
        expect(result.innings.legalBalls).toBe(0);

    });

    it("should complete innings after ten wickets", () => {

        const innings = {
            ...createInnings(),
            wickets: 10
        };

        expect(
            scoring.isInningsComplete(innings, 20)
        ).toBe(true);

    });

    it("should complete innings after twenty overs", () => {

        const innings = {
            ...createInnings(),
            legalBalls: 120
        };

        expect(
            scoring.isInningsComplete(innings, 20)
        ).toBe(true);

    });

    it("should complete innings when target is reached", () => {

        const innings = {
            ...createInnings(),
            runs: 151
        };

        expect(
            scoring.isInningsComplete(
                innings,
                20,
                151
            )
        ).toBe(true);

    });

    it("should reject negative runs", () => {

        expect(() => {

            scoring.applyDelivery(
                createInnings(),
                { runs: -1 }
            );

        }).toThrow();

    });

    it("should reject delivery after innings completion", () => {

        expect(() => {

            scoring.applyDelivery(
                {
                    ...createInnings(),
                    completed: true
                },
                { runs: 4 }
            );

        }).toThrow();

    });

});