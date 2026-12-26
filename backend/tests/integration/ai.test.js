
import {

    describe,
    it,
    expect,
    vi,
    beforeAll,
    beforeEach,
    afterAll

} from "vitest";

import mongoose from "mongoose";
import request from "supertest";

import app from "../../app.js";

import Match from "../../models/match.model.js";
import Ball from "../../models/ball.model.js";

import * as demoService
    from "../../services/demo.service.js";

import * as aiService
    from "../../services/ai.service.js";

import * as commentaryService
    from "../../services/commentary.service.js";

import * as realtimeService
    from "../../services/realtime.service.js";

vi.mock(

    "../../services/ai.service.js",

    () => ({

        generateJSON: vi.fn()
    })
);

vi.mock(

    "../../services/realtime.service.js",

    () => ({

        publishEvent: vi.fn(),

        publishBall: vi.fn()
    })
);

const TEST_DB_URI =
    "mongodb://127.0.0.1:27017/krikbuzz_ai_test";

const BASE_URL = "/matches/demo/ask";

let ball;

beforeAll(async () => {

    await mongoose.connect(TEST_DB_URI);

    if (

        mongoose.connection.name !==
        "krikbuzz_ai_test"

    ) {

        throw new Error(

            "Unsafe test database configuration"
        );
    }

    await Match.createIndexes();

    await Ball.createIndexes();

}, 30000);

beforeEach(async () => {

    vi.resetAllMocks();

    await Ball.deleteMany({});

    await Match.deleteMany({});

    await demoService.initializeDemoMatch();

    ball = await Ball.create({

        matchId: "demo",

        seq: 1,

        cycle: 1,

        innings: 1,

        over: 0,

        ball: 1,

        batter: "Dhoni",

        bowler: "Starc",

        runs: 6,

        extraRuns: 0,

        extraType: "none",

        isLegal: true,

        isWicket: false,

        totalRuns: 6,

        totalWickets: 0,

        legalBalls: 1,

        commentaryStatus: "pending"
    });

    await Match.updateOne(

        { matchId: "demo" },

        {

            $set: {

                lastSeq: 1,

                "innings.0.runs": 6,

                "innings.0.legalBalls": 1
            }
        }
    );
});

afterAll(async () => {

    try {

        if (

            mongoose.connection.readyState === 1 &&

            mongoose.connection.name ===
                "krikbuzz_ai_test"

        ) {

            await Ball.deleteMany({});

            await Match.deleteMany({});
        }

    } finally {

        await mongoose.disconnect();
    }

}, 30000);

describe("Phase 10 - AI Integration", () => {

    it("should persist AI commentary", async () => {

        aiService.generateJSON.mockResolvedValue({

            choice: 0
        });

        await commentaryService.processCommentary(ball);

        const savedBall = await Ball.findById(ball._id);

        expect(savedBall.commentary).toContain("SIX");

        expect(savedBall.commentaryStatus).toBe("completed");

        expect(savedBall.commentarySource).toBe("ai");
    });

    it("should broadcast commentary with ball sequence", async () => {

        aiService.generateJSON.mockResolvedValue({

            choice: 0
        });

        await commentaryService.processCommentary(ball);

        expect(

            realtimeService.publishEvent

        ).toHaveBeenCalledWith(

            "demo",

            expect.objectContaining({

                type: "commentary",

                seq: 1
            })
        );
    });

    it("should persist fallback commentary", async () => {

        aiService.generateJSON.mockRejectedValue(

            new Error("AI unavailable")
        );

        await commentaryService.processCommentary(ball);

        const savedBall = await Ball.findById(ball._id);

        expect(savedBall.commentarySource).toBe("fallback");

        expect(savedBall.commentaryStatus).toBe("completed");
    });

    it("should not broadcast duplicate completed commentary", async () => {

        aiService.generateJSON.mockResolvedValue({

            choice: 0
        });

        await commentaryService.processCommentary(ball);

        await commentaryService.processCommentary(ball);

        expect(

            realtimeService.publishEvent

        ).toHaveBeenCalledTimes(1);
    });

    it("should answer using actual match score", async () => {

        aiService.generateJSON.mockResolvedValue({

            intent: "SCORE",

            player: null
        });

        const res = await request(app)

            .post(BASE_URL)

            .send({

                question: "What is the score?"
            });

        expect(res.status).toBe(200);

        expect(res.body.answer).toContain("6/0");
    });

    it("should answer using actual player runs", async () => {

        aiService.generateJSON.mockResolvedValue({

            intent: "PLAYER_RUNS",

            player: "Dhoni"
        });

        const res = await request(app)

            .post(BASE_URL)

            .send({

                question: "How many runs has Dhoni scored?"
            });

        expect(res.status).toBe(200);

        expect(res.body.answer).toContain("6 runs");
    });

    it("should refuse unsupported questions", async () => {

        aiService.generateJSON.mockResolvedValue({

            intent: "UNSUPPORTED",

            player: null
        });

        const res = await request(app)

            .post(BASE_URL)

            .send({

                question: "Who will win tomorrow?"
            });

        expect(res.status).toBe(200);

        expect(res.body.answer).toContain(

            "don't have enough match data"
        );
    });

    it("should answer factual questions even when AI is unavailable", async () => {

        aiService.generateJSON.mockRejectedValue(
            new Error("Gemini unavailable")
        );

        const res = await request(app)
            .post(BASE_URL)
            .send({
                question: "What is the score?"
            });

        expect(res.status).toBe(200);

        expect(res.body.answer).toContain("6/0");

        expect(
            aiService.generateJSON
        ).not.toHaveBeenCalled();
    });

    it("should reject unknown matches", async () => {

        const res = await request(app)

            .post("/matches/unknown/ask")

            .send({

                question: "What is the score?"
            });

        expect(res.status).toBe(404);
    });

    it("should reject empty questions", async () => {

        const res = await request(app)

            .post(BASE_URL)

            .send({

                question: ""
            });

        expect(res.status).toBe(400);
    });

    it("should answer current run rate without Gemini", async () => {

    const res = await request(app)
        .post(BASE_URL)
        .send({
            question: "What is the current run rate?"
        });

    expect(res.status).toBe(200);
    expect(res.body.answer).toContain("36.00");

    expect(
        aiService.generateJSON
    ).not.toHaveBeenCalled();
});

it("should answer wickets without Gemini", async () => {

    const res = await request(app)
        .post(BASE_URL)
        .send({
            question: "How many wickets have fallen?"
        });

    expect(res.status).toBe(200);
    expect(res.body.answer).toContain("0 wicket");

    expect(
        aiService.generateJSON
    ).not.toHaveBeenCalled();
});

it("should refuse unsupported questions when Gemini fails", async () => {

    aiService.generateJSON.mockRejectedValue(
        new Error("Gemini unavailable")
    );

    const res = await request(app)
        .post(BASE_URL)
        .send({
            question: "What is the weather in London?"
        });

    expect(res.status).toBe(200);

    expect(res.body.answer).toContain(
        "don't have enough match data"
    );
});

it("should use AI for unmatched natural language questions", async () => {

    aiService.generateJSON.mockResolvedValue({
        intent: "SCORE",
        player: null
    });

    const res = await request(app)
        .post(BASE_URL)
        .send({
            question: "Tell me how the batting side is doing."
        });

    expect(res.status).toBe(200);
    expect(res.body.answer).toContain("6/0");

    expect(
        aiService.generateJSON
    ).toHaveBeenCalledTimes(1);
});
});
