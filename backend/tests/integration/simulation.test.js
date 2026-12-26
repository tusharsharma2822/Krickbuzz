
import {
    describe,
    it,
    expect,
    beforeAll,
    beforeEach,
    afterAll
} from "vitest";

import mongoose from "mongoose";
import request from "supertest";

import app from "../../app.js";

import Match from "../../models/match.model.js";
import Ball from "../../models/ball.model.js";
import User from "../../models/user.model.js";
import Prediction from "../../models/prediction.model.js";

import * as demoService from "../../services/demo.service.js";
import * as simulationService from "../../services/simulation.service.js";
import * as jwtUtils from "../../utils/jwt.js";
import * as redis from "../../config/redis.js";

const TEST_DB_URI =
    "mongodb://127.0.0.1:27017/krikbuzz_simulation_test";

const MATCH_BASE_URL = "/matches";

let adminToken;
let fanToken;


// ==============================
// TEST DATABASE SETUP
// ==============================

beforeAll(async () => {

    await mongoose.connect(TEST_DB_URI);

    await redis.connectRedis();

    if (
        mongoose.connection.name !==
        "krikbuzz_simulation_test"
    ) {
        throw new Error(
            "Unsafe test database configuration"
        );
    }

    await Prediction.createIndexes();

    await User.deleteMany({});

    await Match.createIndexes();
    await Ball.createIndexes();
    await User.createIndexes();

    const admin = await User.create({

        name: "Simulation Admin",

        email: "simadmin@example.com",

        password: "unused-test-password",

        role: "admin"
    });

    const fan = await User.create({

        name: "Simulation Fan",

        email: "simfan@example.com",

        password: "unused-test-password",

        role: "fan"
    });

    adminToken = jwtUtils.generateToken(admin);

    fanToken = jwtUtils.generateToken(fan);

}, 30000);


// ==============================
// RESET BEFORE EACH TEST
// ==============================

beforeEach(async () => {

    await Ball.deleteMany({});

    await Match.deleteMany({});

    await demoService.initializeDemoMatch();

    await Prediction.deleteMany({});

});


// ==============================
// CLEANUP TEST DATABASE
// ==============================

afterAll(async () => {

    try {

        if (
            mongoose.connection.readyState === 1 &&
            mongoose.connection.name ===
            "krikbuzz_simulation_test"
        ) {

            await Ball.deleteMany({});

            await Match.deleteMany({});

            await User.deleteMany({});

            await Prediction.deleteMany({});

            await redis.disconnectRedis();
        }

    } finally {

        await mongoose.disconnect();
    }

}, 30000);


// ==============================
// SIMULATION INTEGRATION TESTS
// ==============================

describe("Phase 6 - Simulation Integration", () => {


    // TEST 1: Ball Persistence

    it("should persist a simulated ball", async () => {

        const ball =
            await simulationService.simulateBall(
                "demo",
                { runs: 4 }
            );

        expect(ball.seq).toBe(1);

        expect(ball.totalRuns).toBe(4);

        expect(ball.type).toBe("ball");

        const storedBall = await Ball.findOne({

            matchId: "demo",

            seq: 1
        });

        expect(storedBall).not.toBeNull();

    });


    // TEST 2: Scoreboard Update

    it("should update match scoreboard", async () => {

        await simulationService.simulateBall(
            "demo",
            { runs: 6 }
        );

        const match = await Match.findOne({

            matchId: "demo"
        });

        expect(match.innings[0].runs).toBe(6);

        expect(
            match.innings[0].legalBalls
        ).toBe(1);

        expect(match.lastSeq).toBe(1);

    });


    // TEST 3: Sequence Numbers

    it("should increase sequence numbers", async () => {

        const first =
            await simulationService.simulateBall(
                "demo",
                { runs: 1 }
            );

        const second =
            await simulationService.simulateBall(
                "demo",
                { runs: 4 }
            );

        expect(first.seq).toBe(1);

        expect(second.seq).toBe(2);

    });


    // TEST 4: Wide Ball

    it("should process wide without legal ball", async () => {

        const ball =
            await simulationService.simulateBall(
                "demo",
                {
                    runs: 0,
                    extraRuns: 1,
                    extraType: "wide"
                }
            );

        expect(ball.totalRuns).toBe(1);

        expect(ball.legalBalls).toBe(0);

        expect(ball.isLegal).toBe(false);

    });


    // TEST 5: Wicket

    it("should process wicket correctly", async () => {

        const ball =
            await simulationService.simulateBall(
                "demo",
                {
                    runs: 0,
                    isWicket: true
                }
            );

        expect(ball.totalWickets).toBe(1);

        expect(ball.legalBalls).toBe(1);

    });


    // TEST 6: Over Completion

    it("should complete an over after six legal balls", async () => {

        let ball;

        for (let i = 0; i < 6; i++) {

            ball =
                await simulationService.simulateBall(
                    "demo",
                    { runs: 1 }
                );
        }

        expect(ball.overs).toBe("1.0");

        expect(ball.totalRuns).toBe(6);

    });


    // TEST 7: Innings Transition

    it("should transition to second innings", async () => {

        await Match.updateOne(

            { matchId: "demo" },

            {
                $set: {
                    "innings.0.runs": 150,
                    "innings.0.legalBalls": 119
                }
            }
        );

        const ball =
            await simulationService.simulateBall(
                "demo",
                { runs: 0 }
            );

        const match = await Match.findOne({

            matchId: "demo"
        });

        expect(ball.inningsCompleted).toBe(true);

        expect(match.currentInnings).toBe(2);

        expect(match.target).toBe(151);

    });


    // TEST 8: Match Completion

    it("should complete match after successful chase", async () => {

        await Match.updateOne(

            { matchId: "demo" },

            {
                $set: {

                    currentInnings: 2,

                    target: 151,

                    "innings.0.runs": 150,

                    "innings.0.completed": true,

                    "innings.1.runs": 150
                }
            }
        );

        const ball =
            await simulationService.simulateBall(
                "demo",
                { runs: 1 }
            );

        const match = await Match.findOne({

            matchId: "demo"
        });

        expect(ball.matchCompleted).toBe(true);

        expect(match.status).toBe("completed");

        expect(match.result).toBe(
            "AUS won by 10 wickets"
        );

    });


    // TEST 9: Continuous Demo Restart

    it("should restart demo without resetting sequence", async () => {

        await Match.updateOne(

            { matchId: "demo" },

            {
                $set: {

                    status: "completed",

                    lastSeq: 100,

                    cycle: 1
                }
            }
        );

        const ball =
            await simulationService.simulateBall(
                "demo",
                { runs: 1 }
            );

        expect(ball.seq).toBe(101);

        expect(ball.cycle).toBe(2);

        expect(ball.innings).toBe(1);

        expect(ball.totalRuns).toBe(1);

    });


    // TEST 10: Crash Recovery

    it("should recover an interrupted scoreboard update", async () => {

        await simulationService.simulateBall(
            "demo",
            { runs: 4 }
        );

        await Match.updateOne(

            { matchId: "demo" },

            {
                $set: {

                    lastSeq: 0,

                    "innings.0.runs": 0,

                    "innings.0.legalBalls": 0
                }
            }
        );

        const ball =
            await simulationService.simulateBall(
                "demo",
                { runs: 1 }
            );

        expect(ball.seq).toBe(2);

        expect(ball.totalRuns).toBe(5);

        expect(ball.legalBalls).toBe(2);

    });


    // TEST 11: Concurrent Simulation

    it("should reject concurrent simulation", async () => {

        const results =
            await Promise.allSettled([

                simulationService.simulateBall(
                    "demo",
                    { runs: 1 }
                ),

                simulationService.simulateBall(
                    "demo",
                    { runs: 1 }
                )
            ]);

        expect(

            results.filter(
                result =>
                    result.status === "fulfilled"
            )

        ).toHaveLength(1);

        expect(

            results.filter(
                result =>
                    result.status === "rejected"
            )

        ).toHaveLength(1);

    });


    // TEST 12: Free Hit Handling

    it("should prevent ordinary wicket on free hit", async () => {

        await simulationService.simulateBall(
            "demo",
            {
                runs: 0,
                extraRuns: 1,
                extraType: "no-ball"
            }
        );

        const ball =
            await simulationService.simulateBall(
                "demo",
                {
                    runs: 0,
                    isWicket: true
                }
            );

        expect(ball.isWicket).toBe(false);

        expect(ball.totalWickets).toBe(0);

    });


    // TEST 13: Unauthenticated Request

    it("should reject simulation without authentication", async () => {

        const res = await request(app)

            .post(
                `${MATCH_BASE_URL}/demo/simulate`
            );

        expect(res.status).toBe(401);

    });


    // TEST 14: Fan Authorization

    it("should reject simulation by fan", async () => {

        const res = await request(app)

            .post(
                `${MATCH_BASE_URL}/demo/simulate`
            )

            .set(
                "Authorization",
                `Bearer ${fanToken}`
            );

        expect(res.status).toBe(403);

    });


    // TEST 15: Admin Authorization

    it("should allow simulation by admin", async () => {

        const res = await request(app)

            .post(
                `${MATCH_BASE_URL}/demo/simulate`
            )

            .set(
                "Authorization",
                `Bearer ${adminToken}`
            );

        expect(res.status).toBe(200);

        expect(res.body.ball.seq).toBe(1);

    });

});
