import {
    describe,
    it,
    expect
} from "vitest";

import {
    formatOvers,
    calculateRunRate,
    getCurrentInnings,
    getChaseInformation,
    getBallLabel,
    mergeBalls,
    getCurrentOverBalls,
    getLatestSequence
} from "../utils/cricket.js";

const match = {
    cycle: 1,
    currentInnings: 2,
    totalOvers: 20,
    target: 187,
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

describe("Cricket utilities", () => {
    it("formats zero overs", () => {
        expect(formatOvers(0)).toBe("0.0");
    });

    it("formats partial overs", () => {
        expect(formatOvers(92)).toBe("15.2");
    });

    it("formats completed overs", () => {
        expect(formatOvers(120)).toBe("20.0");
    });

    it("calculates correct run rate", () => {
        expect(
            calculateRunRate(142, 92)
        ).toBe(9.26);
    });

    it("handles zero legal balls", () => {
        expect(
            calculateRunRate(5, 0)
        ).toBe(0);
    });

    it("returns current innings", () => {
        expect(
            getCurrentInnings(match).number
        ).toBe(2);
    });

    it("calculates chase information", () => {
        expect(
            getChaseInformation(match)
        ).toEqual({
            runsRequired: 45,
            ballsRemaining: 28,
            requiredRunRate: 9.64
        });
    });

    it("handles first innings", () => {
        expect(
            getChaseInformation({
                ...match,
                currentInnings: 1
            })
        ).toBeNull();
    });

    it("labels wicket deliveries", () => {
        expect(
            getBallLabel({ isWicket: true })
        ).toBe("W");
    });

    it("labels wide deliveries", () => {
        expect(
            getBallLabel({ extraType: "wide" })
        ).toBe("Wd");
    });

    it("labels no-ball deliveries", () => {
        expect(
            getBallLabel({ extraType: "no-ball" })
        ).toBe("Nb");
    });

    it("labels boundary deliveries", () => {
        expect(
            getBallLabel({ runs: 4 })
        ).toBe("4");
    });

    it("deduplicates deliveries by sequence", () => {
        expect(
            mergeBalls(
                [{ seq: 1 }],
                [{ seq: 1 }, { seq: 2 }]
            )
        ).toHaveLength(2);
    });

    it("sorts deliveries by sequence", () => {
        expect(
            mergeBalls(
                [{ seq: 3 }],
                [{ seq: 1 }, { seq: 2 }]
            ).map(ball => ball.seq)
        ).toEqual([1, 2, 3]);
    });

    it("updates existing commentary", () => {
        expect(
            mergeBalls(
                [{ seq: 1, commentary: null }],
                [{ seq: 1, commentary: "FOUR!" }]
            )[0].commentary
        ).toBe("FOUR!");
    });

    it("filters current over and cycle", () => {
        const balls = [
            {
                seq: 1,
                cycle: 1,
                innings: 2,
                over: 14
            },
            {
                seq: 2,
                cycle: 1,
                innings: 2,
                over: 15
            },
            {
                seq: 3,
                cycle: 2,
                innings: 2,
                over: 15
            }
        ];

        expect(
            getCurrentOverBalls(match, balls)
                .map(ball => ball.seq)
        ).toEqual([2]);
    });

    it("returns latest sequence", () => {
        expect(
            getLatestSequence([
                { seq: 3 },
                { seq: 7 },
                { seq: 4 }
            ])
        ).toBe(7);
    });

    it("handles empty ball history", () => {
        expect(getLatestSequence([])).toBe(0);
    });
});