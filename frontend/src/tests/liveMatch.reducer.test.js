import {
    describe,
    it,
    expect
} from "vitest";

import {
    isValidSequence,
    classifySequence,
    requiresSnapshot,
    applyBallToMatch,
    applyCommentaryEvent,
    retainRecentCycles
} from "../utils/liveMatch.js";

const match = {
    matchId: "demo",
    cycle: 1,
    lastSeq: 10,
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

const ball = {
    type: "ball",
    matchId: "demo",
    seq: 11,
    cycle: 1,
    innings: 2,
    totalRuns: 148,
    totalWickets: 3,
    legalBalls: 93,
    runs: 6,
    extraRuns: 0,
    isLegal: true,
    isWicket: false
};

describe("Phase 18 - Live match utilities", () => {
    it("validates sequence numbers", () => {
        expect(isValidSequence(1)).toBe(true);
        expect(isValidSequence(0)).toBe(false);
        expect(isValidSequence(1.5)).toBe(false);
        expect(isValidSequence("1")).toBe(false);
    });

    it("detects next sequence", () => {
        expect(
            classifySequence(10, 11)
        ).toBe("next");
    });

    it("detects duplicate sequence", () => {
        expect(
            classifySequence(10, 10)
        ).toBe("duplicate");
    });

    it("detects sequence gaps", () => {
        expect(
            classifySequence(10, 13)
        ).toBe("gap");
    });

    it("rejects invalid sequences", () => {
        expect(
            classifySequence(10, null)
        ).toBe("invalid");
    });

    it("updates scoreboard from a delivery", () => {
        const updated = applyBallToMatch(
            match,
            ball
        );

        expect(
            updated.innings[1].runs
        ).toBe(148);

        expect(
            updated.innings[1].overs
        ).toBe("15.3");

        expect(
            updated.lastSeq
        ).toBe(11);
    });

    it("preserves previous innings", () => {
        const updated = applyBallToMatch(
            match,
            ball
        );

        expect(updated.innings[0])
            .toEqual(match.innings[0]);

        expect(match.innings[1].runs)
            .toBe(142);
    });

    it("ignores already applied deliveries", () => {
        const updated = applyBallToMatch(
            match,
            {
                ...ball,
                seq: 10
            }
        );

        expect(updated).toBe(match);
    });

    it("requires snapshot on cycle change", () => {
        expect(
            requiresSnapshot(match, {
                ...ball,
                cycle: 2
            })
        ).toBe(true);
    });

    it("requires snapshot on innings completion", () => {
        expect(
            requiresSnapshot(match, {
                ...ball,
                inningsCompleted: true
            })
        ).toBe(true);
    });

    it("merges asynchronous commentary", () => {
        const updated = applyCommentaryEvent(
            [
                {
                    ...ball,
                    commentary: null
                }
            ],
            {
                seq: 11,
                commentary: "SIX!",
                source: "ai"
            }
        );

        expect(
            updated[0].commentary
        ).toBe("SIX!");

        expect(
            updated[0].commentaryStatus
        ).toBe("completed");
    });

    it("retains current and previous cycles", () => {
        const balls = [
            { seq: 1, cycle: 1 },
            { seq: 2, cycle: 2 },
            { seq: 3, cycle: 3 }
        ];

        expect(
            retainRecentCycles(balls, 3)
                .map(item => item.seq)
        ).toEqual([2, 3]);
    });
});