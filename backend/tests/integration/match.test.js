import {
    describe,
    it,
    expect,
    beforeAll,
    afterAll
} from "vitest";

import request from "supertest";
import mongoose from "mongoose";

import app from "../../app.js";

import Match from "../../models/match.model.js";
import Ball from "../../models/ball.model.js";

import * as demoService from "../../services/demo.service.js";

const TEST_DB_URI =
    "mongodb://127.0.0.1:27017/krikbuzz_match_test";

const MATCH_BASE_URL = "/matches";

beforeAll(async () => {

    await mongoose.connect(TEST_DB_URI);

    if (
        mongoose.connection.name !== "krikbuzz_match_test"
    ) {
        throw new Error(
            "Unsafe test database configuration"
        );
    }

    await Match.deleteMany({});
    await Ball.deleteMany({});

    await Match.createIndexes();
    await Ball.createIndexes();

    await demoService.initializeDemoMatch();

    await Ball.insertMany(

        [1, 2, 3].map((seq) => ({

            matchId: "demo",

            seq,

            cycle: 1,

            innings: 1,

            over: 0,

            ball: seq,

            batter: "Test Batter",

            bowler: "Test Bowler",

            runs: 1,

            extraRuns: 0,

            extraType: "none",

            isLegal: true,

            isWicket: false,

            totalRuns: seq,

            totalWickets: 0,

            legalBalls: seq

        }))

    );

    await Match.updateOne(
        { matchId: "demo" },
        {
            $set: {
                "innings.0.runs": 3,
                "innings.0.legalBalls": 3,
                lastSeq: 3
            }
        }
    );

}, 30000);

afterAll(async () => {

    try {

        if (
            mongoose.connection.readyState === 1 &&
            mongoose.connection.name === "krikbuzz_match_test"
        ) {

            await Ball.deleteMany({});
            await Match.deleteMany({});

        }

    } finally {

        await mongoose.disconnect();

    }

}, 30000);

describe("Phase 5 - Match API", () => {

    it("should return all matches", async () => {

        const res = await request(app)
            .get(MATCH_BASE_URL);

        expect(res.status).toBe(200);

        expect(
            Array.isArray(res.body.matches)
        ).toBe(true);

    });

    it("should contain the demo match", async () => {

        const res = await request(app)
            .get(MATCH_BASE_URL);

        expect(res.body.matches).toEqual(

            expect.arrayContaining([

                expect.objectContaining({
                    matchId: "demo",
                    isDemo: true
                })

            ])

        );

    });

    it("should return demo match details", async () => {

        const res = await request(app)
            .get(`${MATCH_BASE_URL}/demo`);

        expect(res.status).toBe(200);

        expect(res.body.match.matchId).toBe("demo");

        expect(res.body.match.status).toBe("live");

    });

    it("should return calculated scorecard", async () => {

        const res = await request(app)
            .get(`${MATCH_BASE_URL}/demo`);

        const innings = res.body.match.innings[0];

        expect(innings.runs).toBe(3);
        expect(innings.overs).toBe("0.3");
        expect(innings.runRate).toBe(6);

    });

    it("should return 404 for unknown match", async () => {

        const res = await request(app)
            .get(`${MATCH_BASE_URL}/unknown`);

        expect(res.status).toBe(404);

    });

    it("should return persisted ball history", async () => {

        const res = await request(app)
            .get(`${MATCH_BASE_URL}/demo/balls`);

        expect(res.status).toBe(200);
        expect(res.body.balls).toHaveLength(3);

    });

    it("should return balls in sequence order", async () => {

        const res = await request(app)
            .get(`${MATCH_BASE_URL}/demo/balls`);

        expect(

            res.body.balls.map(
                (ball) => ball.seq
            )

        ).toEqual([1, 2, 3]);

    });

    it("should return balls after since sequence", async () => {

        const res = await request(app)
            .get(
                `${MATCH_BASE_URL}/demo/balls?since=1`
            );

        expect(res.status).toBe(200);

        expect(

            res.body.balls.map(
                (ball) => ball.seq
            )

        ).toEqual([2, 3]);

    });

    it("should reject invalid since sequence", async () => {

        const res = await request(app)
            .get(
                `${MATCH_BASE_URL}/demo/balls?since=-1`
            );

        expect(res.status).toBe(400);

    });

    it("should not reset existing demo match", async () => {

        await demoService.initializeDemoMatch();

        const match = await Match.findOne({
            matchId: "demo"
        });

        expect(match.lastSeq).toBe(3);
        expect(match.innings[0].runs).toBe(3);

        expect(

            await Match.countDocuments({
                matchId: "demo"
            })

        ).toBe(1);

    });

});