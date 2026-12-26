import {

    describe,
    it,
    expect,
    vi,
    beforeEach

} from "vitest";

import * as aiService
    from "../../services/ai.service.js";

import * as commentaryService
    from "../../services/commentary.service.js";

import * as askService
    from "../../services/ask.service.js";

import * as askValidator
    from "../../validators/ask.validator.js";

vi.mock(

    "../../services/ai.service.js",

    () => ({

        generateJSON: vi.fn()
    })
);

const ball = {

    batter: "Dhoni",

    bowler: "Starc",

    runs: 6,

    extraRuns: 0,

    extraType: "none",

    isWicket: false,

    totalRuns: 145,

    totalWickets: 4
};

const stats = {

    battingTeam: "IND",

    runs: 145,

    wickets: 4,

    overs: "15.4",

    runRate: 9.25,

    target: 174,

    runsRequired: 29,

    ballsRemaining: 26,

    requiredRunRate: 6.69,

    status: "live",

    battingStats: [

        {

            _id: "Dhoni",

            runs: 45,

            fours: 3,

            sixes: 2
        }
    ]
};

beforeEach(() => {

    vi.resetAllMocks();
});

describe("Phase 10 - AI Commentary", () => {

    it("should generate six commentary options", () => {

        const options =
            commentaryService.buildCommentaryOptions(ball);

        expect(options).toHaveLength(3);

        expect(options[0]).toContain("SIX");
    });

    it("should generate wicket commentary", () => {

        const options =
            commentaryService.buildCommentaryOptions({

                ...ball,

                runs: 0,

                isWicket: true
            });

        expect(options[0]).toContain("WICKET");
    });

    it("should generate wide commentary", () => {

        const options =
            commentaryService.buildCommentaryOptions({

                ...ball,

                runs: 0,

                extraRuns: 1,

                extraType: "wide"
            });

        expect(options[0]).toContain("Wide");
    });

    it("should select verified AI commentary", async () => {

        aiService.generateJSON.mockResolvedValue({

            choice: 1
        });

        const result =
            await commentaryService.generateCommentary(ball);

        expect(result.source).toBe("ai");

        expect(result.commentary).toBe(

            commentaryService
                .buildCommentaryOptions(ball)[1]
        );
    });

    it("should use fallback when Gemini fails", async () => {

        aiService.generateJSON.mockRejectedValue(

            new Error("AI unavailable")
        );

        const result =
            await commentaryService.generateCommentary(ball);

        expect(result.source).toBe("fallback");

        expect(result.commentary).toContain("SIX");
    });

    it("should reject invalid AI choices", async () => {

        aiService.generateJSON.mockResolvedValue({

            choice: 999
        });

        const result =
            await commentaryService.generateCommentary(ball);

        expect(result.source).toBe("fallback");
    });
});

describe("Phase 10 - Grounded Answers", () => {

    it("should return verified score", () => {

        const answer = askService.buildAnswer({

            intent: "SCORE"

        }, stats);

        expect(answer).toContain("145/4");

        expect(answer).toContain("15.4");
    });

    it("should return verified chase statistics", () => {

        const answer = askService.buildAnswer({

            intent: "CHASE"

        }, stats);

        expect(answer).toContain("29 runs");

        expect(answer).toContain("26 balls");
    });

    it("should return top scorer", () => {

        const answer = askService.buildAnswer({

            intent: "TOP_SCORER"

        }, stats);

        expect(answer).toContain("Dhoni");

        expect(answer).toContain("45");
    });

    it("should return verified player statistics", () => {

        const answer = askService.buildAnswer({

            intent: "PLAYER_RUNS",

            player: "Dhoni"

        }, stats);

        expect(answer).toContain("45 runs");
    });

    it("should refuse unknown players", () => {

        const answer = askService.buildAnswer({

            intent: "PLAYER_RUNS",

            player: "Unknown Player"

        }, stats);

        expect(answer).toContain(

            "don't have enough match data"
        );
    });

    it("should refuse unsupported questions", () => {

        const answer = askService.buildAnswer({

            intent: "UNSUPPORTED"

        }, stats);

        expect(answer).toContain(

            "don't have enough match data"
        );
    });

    it("should not invent a match winner", () => {

        const answer = askService.buildAnswer({

            intent: "MATCH_RESULT"

        }, stats);

        expect(answer).toContain(

            "still in progress"
        );
    });
});

describe("Phase 10 - Ask Validation", () => {

    it("should accept valid questions", () => {

        expect(

            askValidator.askSchema.safeParse({

                question: "What is the score?"
            }).success

        ).toBe(true);
    });

    it("should reject empty questions", () => {

        expect(

            askValidator.askSchema.safeParse({

                question: ""
            }).success

        ).toBe(false);
    });

    it("should reject oversized questions", () => {

        expect(

            askValidator.askSchema.safeParse({

                question: "a".repeat(301)
            }).success

        ).toBe(false);
    });
});
