import {
    describe,
    it,
    expect
} from "vitest";

import * as deliveryUtils from "../../utils/delivery.js";

import * as matchLifecycle from "../../utils/matchLifecycle.js";

describe("Phase 6 - Simulator Utilities", () => {

    it("should generate valid deliveries", () => {

        for (let i = 0; i < 1000; i++) {

            const delivery =
                deliveryUtils.generateDelivery();

            expect(
                [0, 1, 2, 3, 4, 6]
            ).toContain(delivery.runs);

            expect(
                ["none", "wide", "no-ball"]
            ).toContain(delivery.extraType);

            expect(
                delivery.extraRuns
            ).toBeGreaterThanOrEqual(0);
        }
    });

    it("should generate valid extras", () => {

        for (let i = 0; i < 1000; i++) {

            const delivery =
                deliveryUtils.generateDelivery();

            if (delivery.extraType !== "none") {

                expect(
                    delivery.extraRuns
                ).toBeGreaterThanOrEqual(1);

                expect(
                    delivery.isWicket
                ).toBe(false);
            }
        }
    });

    it("should initialize a fresh innings", () => {

        const innings =
            matchLifecycle.createInnings(
                1,
                "IND",
                "AUS"
            );

        expect(innings.runs).toBe(0);

        expect(innings.wickets).toBe(0);

        expect(innings.legalBalls).toBe(0);

        expect(innings.completed).toBe(false);

        expect(innings.strikerIndex).toBe(0);

        expect(innings.nonStrikerIndex).toBe(1);
    });

    it("should rotate strike", () => {

        const innings =
            matchLifecycle.createInnings(
                1,
                "IND",
                "AUS"
            );

        matchLifecycle.rotateStrike(innings);

        expect(innings.strikerIndex).toBe(1);

        expect(innings.nonStrikerIndex).toBe(0);
    });

    it("should calculate victory by runs", () => {

        const match = {

            innings: [

                {
                    battingTeam: "IND",
                    runs: 180
                },

                {
                    battingTeam: "AUS",
                    runs: 160,
                    wickets: 8
                }
            ]
        };

        expect(
            matchLifecycle.calculateResult(match)
        ).toBe("IND won by 20 runs");
    });

    it("should calculate victory by wickets", () => {

        const match = {

            innings: [

                {
                    battingTeam: "IND",
                    runs: 180
                },

                {
                    battingTeam: "AUS",
                    runs: 181,
                    wickets: 4
                }
            ]
        };

        expect(
            matchLifecycle.calculateResult(match)
        ).toBe("AUS won by 6 wickets");
    });

    it("should calculate tied match", () => {

        const match = {

            innings: [

                {
                    battingTeam: "IND",
                    runs: 180
                },

                {
                    battingTeam: "AUS",
                    runs: 180,
                    wickets: 10
                }
            ]
        };

        expect(
            matchLifecycle.calculateResult(match)
        ).toBe("Match tied");
    });

    it("should reset demo without resetting sequence", () => {

        const match = {

            cycle: 1,

            lastSeq: 250,

            status: "completed",

            currentInnings: 2,

            target: 180,

            result: "IND won",

            teamA: {
                shortName: "IND"
            },

            teamB: {
                shortName: "AUS"
            }
        };

        matchLifecycle.resetDemoMatch(match);

        expect(match.cycle).toBe(2);

        expect(match.lastSeq).toBe(250);

        expect(match.status).toBe("live");

        expect(match.currentInnings).toBe(1);

        expect(match.target).toBeNull();

        expect(match.innings[0].runs).toBe(0);
    });

});