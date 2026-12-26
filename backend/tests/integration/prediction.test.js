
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

import User from "../../models/user.model.js";
import Match from "../../models/match.model.js";
import Ball from "../../models/ball.model.js";
import Prediction from "../../models/prediction.model.js";

import * as jwtUtils
    from "../../utils/jwt.js";

import * as demoService
    from "../../services/demo.service.js";

import * as predictionService
    from "../../services/prediction.service.js";

import * as simulationService
    from "../../services/simulation.service.js";

import * as leaderboardService
    from "../../services/leaderboard.service.js";

import * as redis
    from "../../config/redis.js";

const TEST_DB_URI =
    "mongodb://127.0.0.1:27017/krikbuzz_prediction_test";

const BASE_URL = "/matches/demo";

let fan;
let secondFan;
let admin;

let fanToken;
let secondFanToken;
let adminToken;

const validPrediction = {

    innings: 1,

    over: 0,

    bucket: "6-10"
};

const submit = (
    token = fanToken,
    data = validPrediction
) => {

    return request(app)

        .post(`${BASE_URL}/predictions`)

        .set(
            "Authorization",
            `Bearer ${token}`
        )

        .send(data);
};

const completeOver = async (
    runs = 1
) => {

    for (let i = 0; i < 6; i++) {

        await simulationService.simulateBall(

            "demo",

            { runs }
        );
    }
};

beforeAll(async () => {

    await mongoose.connect(TEST_DB_URI);

    await redis.connectRedis();

    if (

        mongoose.connection.name !==

        "krikbuzz_prediction_test"

    ) {

        throw new Error(
            "Unsafe test database configuration"
        );
    }

    await User.deleteMany({});

    await User.createIndexes();

    await Match.createIndexes();

    await Ball.createIndexes();

    await Prediction.createIndexes();

    fan = await User.create({

        name: "Prediction Fan",

        email: "predictionfan@example.com",

        password: "unused-test-password",

        role: "fan"
    });

    secondFan = await User.create({

        name: "Second Fan",

        email: "secondfan@example.com",

        password: "unused-test-password",

        role: "fan"
    });

    admin = await User.create({

        name: "Prediction Admin",

        email: "predictionadmin@example.com",

        password: "unused-test-password",

        role: "admin"
    });

    fanToken =
        jwtUtils.generateToken(fan);

    secondFanToken =
        jwtUtils.generateToken(secondFan);

    adminToken =
        jwtUtils.generateToken(admin);

}, 30000);

beforeEach(async () => {

    await Prediction.deleteMany({});

    await Ball.deleteMany({});

    await Match.deleteMany({});

    await demoService.initializeDemoMatch();
});

afterAll(async () => {

    try {

        if (

            mongoose.connection.readyState === 1 &&

            mongoose.connection.name ===

            "krikbuzz_prediction_test"

        ) {

            await Prediction.deleteMany({});

            await Ball.deleteMany({});

            await Match.deleteMany({});

            await User.deleteMany({});

            await redis.disconnectRedis();
        }

    } finally {

        await mongoose.disconnect();
    }

}, 30000);

describe("Phase 8 - Prediction Integration", () => {

    it("should submit a valid prediction", async () => {

        const res = await submit();

        expect(res.status).toBe(201);

        expect(
            res.body.prediction.status
        ).toBe("pending");
    });

    it("should reject unauthenticated predictions", async () => {

        const res = await request(app)

            .post(`${BASE_URL}/predictions`)

            .send(validPrediction);

        expect(res.status).toBe(401);
    });

    it("should reject admin predictions", async () => {

        const res = await submit(adminToken);

        expect(res.status).toBe(403);
    });

    it("should reject duplicate predictions", async () => {

        expect(
            (await submit()).status
        ).toBe(201);

        const res = await submit();

        expect(res.status).toBe(409);
    });

    it("should reject invalid buckets", async () => {

        const res = await submit(

            fanToken,

            {
                ...validPrediction,
                bucket: "20+"
            }
        );

        expect(res.status).toBe(400);
    });

    it("should reject invalid innings", async () => {

        const res = await submit(

            fanToken,

            {
                ...validPrediction,
                innings: 2
            }
        );

        expect(res.status).toBe(400);
    });

    it("should reject invalid over", async () => {

        const res = await submit(

            fanToken,

            {
                ...validPrediction,
                over: 20
            }
        );

        expect(res.status).toBe(400);
    });

    it("should lock prediction after first delivery", async () => {

        await simulationService.simulateBall(

            "demo",

            { runs: 1 }
        );

        const res = await submit();

        expect(res.status).toBe(409);
    });

    it("should lock prediction after an illegal delivery", async () => {

        await simulationService.simulateBall(

            "demo",

            {
                runs: 0,
                extraRuns: 1,
                extraType: "wide"
            }
        );

        const res = await submit();

        expect(res.status).toBe(409);
    });

    it("should allow prediction for an upcoming over", async () => {

        await simulationService.simulateBall(

            "demo",

            { runs: 1 }
        );

        const res = await submit(

            fanToken,

            {
                ...validPrediction,
                over: 1
            }
        );

        expect(res.status).toBe(201);
    });

    it("should allow different fans to predict the same over", async () => {

        expect(
            (await submit(fanToken)).status
        ).toBe(201);

        expect(
            (await submit(secondFanToken)).status
        ).toBe(201);
    });

    it("should award 10 points for correct prediction", async () => {

        expect(
            (await submit()).status
        ).toBe(201);

        await completeOver(1);

        const prediction =
            await Prediction.findOne({
                userId: fan._id
            });

        expect(prediction.points).toBe(10);

        expect(prediction.actualRuns).toBe(6);

        expect(prediction.status).toBe("settled");
    });

    it("should award 3 points for adjacent prediction", async () => {

        expect(

            (await submit(

                fanToken,

                {
                    ...validPrediction,
                    bucket: "0-5"
                }

            )).status

        ).toBe(201);

        await completeOver(1);

        const prediction =
            await Prediction.findOne({
                userId: fan._id
            });

        expect(prediction.points).toBe(3);
    });

    it("should award zero for incorrect prediction", async () => {

        expect(

            (await submit(

                fanToken,

                {
                    ...validPrediction,
                    bucket: "0-5"
                }

            )).status

        ).toBe(201);

        await completeOver(4);

        const prediction =
            await Prediction.findOne({
                userId: fan._id
            });

        expect(prediction.points).toBe(0);

        expect(prediction.status).toBe("settled");
    });

    it("should not settle an over before six legal balls", async () => {

        expect(
            (await submit()).status
        ).toBe(201);

        for (let i = 0; i < 5; i++) {

            await simulationService.simulateBall(

                "demo",

                { runs: 1 }
            );
        }

        const prediction =
            await Prediction.findOne({
                userId: fan._id
            });

        expect(prediction.status).toBe("pending");
    });

    it("should prevent duplicate point settlement", async () => {

        expect(
            (await submit()).status
        ).toBe(201);

        await completeOver(1);

        const result =
            await predictionService.settleOver(

                "demo",
                1,
                1,
                0
            );

        expect(result.settled).toBe(0);

        const leaderboard =
            await leaderboardService.getLeaderboard(
                "demo"
            );

        expect(
            leaderboard[0].points
        ).toBe(10);
    });

    it("should rank fans by points", async () => {

        expect(
            (await submit(fanToken)).status
        ).toBe(201);

        expect(

            (await submit(

                secondFanToken,

                {
                    ...validPrediction,
                    bucket: "0-5"
                }

            )).status

        ).toBe(201);

        await completeOver(1);

        const res = await request(app)

            .get(`${BASE_URL}/leaderboard`);

        expect(res.status).toBe(200);

        expect(
            res.body.leaderboard[0].points
        ).toBe(10);

        expect(
            res.body.leaderboard[0].rank
        ).toBe(1);

        expect(
            res.body.leaderboard[1].points
        ).toBe(3);
    });

    it("should return only authenticated user's predictions", async () => {

        expect(
            (await submit(fanToken)).status
        ).toBe(201);

        expect(
            (await submit(secondFanToken)).status
        ).toBe(201);

        const res = await request(app)

            .get(`${BASE_URL}/predictions/me`)

            .set(

                "Authorization",

                `Bearer ${fanToken}`
            );

        expect(res.status).toBe(200);

        expect(
            res.body.predictions
        ).toHaveLength(1);

        expect(
            res.body.predictions[0].userId
        ).toBe(fan._id.toString());
    });

    it("should allow the same prediction in a new cycle", async () => {

        expect(
            (await submit()).status
        ).toBe(201);

        await Match.updateOne(

            { matchId: "demo" },

            {
                $set: {
                    cycle: 2
                }
            }
        );

        const res = await submit();

        expect(res.status).toBe(201);

        expect(
            res.body.prediction.cycle
        ).toBe(2);
    });

    it("should cancel unfinished over predictions when innings ends", async () => {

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

        expect(

            (await submit(

                fanToken,

                {
                    innings: 2,
                    over: 0,
                    bucket: "0-5"
                }

            )).status

        ).toBe(201);

        await simulationService.simulateBall(

            "demo",

            { runs: 1 }
        );

        const prediction =
            await Prediction.findOne({
                userId: fan._id
            });

        expect(
            prediction.status
        ).toBe("cancelled");
    });

    it("should recover interrupted prediction settlement", async () => {

        expect(
            (await submit()).status
        ).toBe(201);

        await completeOver(1);

        await Prediction.updateOne(

            { userId: fan._id },

            {
                $set: {

                    status: "pending",

                    points: 0,

                    actualRuns: null,

                    actualBucket: null,

                    settledAt: null
                }
            }
        );

        await predictionService
            .recoverPendingPredictions("demo");

        const prediction =
            await Prediction.findOne({
                userId: fan._id
            });

        expect(
            prediction.status
        ).toBe("settled");

        expect(
            prediction.points
        ).toBe(10);
    });
});
