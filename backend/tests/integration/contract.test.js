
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

import User from "../../models/user.model.js";

import Match from "../../models/match.model.js";

import Ball from "../../models/ball.model.js";

import * as demoService
    from "../../services/demo.service.js";

const TEST_DB_URI =
    "mongodb://127.0.0.1:27017/krikbuzz_contract_test";

const testUser = {

    name: "Contract Test Fan",

    email: "contract@example.com",

    password: "SecurePassword123"
};

let token;

beforeAll(async () => {

    await mongoose.connect(TEST_DB_URI);

    await mongoose.connection.dropDatabase();

    await Promise.all([

        User.createIndexes(),

        Match.createIndexes(),

        Ball.createIndexes()
    ]);

    await demoService.initializeDemoMatch();
});

afterAll(async () => {

    if (mongoose.connection.readyState === 1) {

        await mongoose.connection.dropDatabase();

        await mongoose.disconnect();
    }
});

describe("Phase 12 - API Contract", () => {

    it("should expose mandatory health endpoint", async () => {

        const res = await request(app)

            .get("/api/health");

        expect(res.status).toBe(200);

        expect(res.body).toEqual({

            status: "ok"
        });
    });

    it("should expose mandatory signup endpoint", async () => {

        const res = await request(app)

            .post("/api/auth/signup")

            .send(testUser);

        expect(res.status).toBe(201);

        expect(res.body.token).toBeDefined();

        expect(res.body.user.role).toBe("fan");

        expect(res.body.user.password).toBeUndefined();

        token = res.body.token;
    });

    it("should expose mandatory login endpoint", async () => {

        const res = await request(app)

            .post("/api/auth/login")

            .send({

                email: testUser.email,

                password: testUser.password
            });

        expect(res.status).toBe(200);

        expect(res.body.token).toBeDefined();

        expect(res.body.user).toBeDefined();
    });

    it("should authenticate bearer tokens", async () => {

        const res = await request(app)

            .get("/api/auth/me")

            .set("Authorization", `Bearer ${token}`);

        expect(res.status).toBe(200);

        expect(res.body.user.email).toBe(testUser.email);
    });

    it("should expose mandatory matches endpoint", async () => {

        const res = await request(app)

            .get("/api/matches");

        expect(res.status).toBe(200);

        expect(Array.isArray(res.body.matches)).toBe(true);

        expect(

            res.body.matches.some(

                match => match.matchId === "demo"
            )

        ).toBe(true);
    });

    it("should expose mandatory balls endpoint", async () => {

        const res = await request(app)

            .get("/api/matches/demo/balls?since=0");

        expect(res.status).toBe(200);

        expect(Array.isArray(res.body.balls)).toBe(true);
    });

    it("should reject unauthenticated predictions", async () => {

        const res = await request(app)

            .post("/api/matches/demo/predictions")

            .send({

                innings: 1,

                over: 0,

                bucket: "6-10"
            });

        expect(res.status).toBe(401);
    });

    it("should expose mandatory leaderboard endpoint", async () => {

        const res = await request(app)

            .get("/api/matches/demo/leaderboard");

        expect(res.status).toBe(200);

        expect(

            Array.isArray(res.body.leaderboard)

        ).toBe(true);
    });

    it("should reject unauthenticated chat", async () => {

        const res = await request(app)

            .post("/api/matches/demo/chat")

            .send({

                text: "Hello cricket fans!"
            });

        expect(res.status).toBe(401);
    });

    it("should validate Ask the Match requests", async () => {

        const res = await request(app)

            .post("/api/matches/demo/ask")

            .send({

                question: ""
            });

        expect(res.status).toBe(400);
    });

    it("should reject unauthenticated simulation", async () => {

        const res = await request(app)

            .post("/api/matches/demo/simulate");

        expect(res.status).toBe(401);
    });

    it("should reject simulation by a fan", async () => {

        const res = await request(app)

            .post("/api/matches/demo/simulate")

            .set("Authorization", `Bearer ${token}`);

        expect(res.status).toBe(403);
    });

    it("should prevent role escalation during signup", async () => {

        const res = await request(app)

            .post("/api/auth/signup")

            .send({

                name: "Malicious User",

                email: "malicious@example.com",

                password: "SecurePassword123",

                role: "admin"
            });

        expect(res.status).toBe(400);
    });

    it("should preserve legacy health endpoint", async () => {

        const res = await request(app)

            .get("/health");

        expect(res.status).toBe(200);

        expect(res.body).toEqual({

            status: "ok"
        });
    });

    it("should return 404 for unknown API routes", async () => {

        const res = await request(app)

            .get("/api/unknown");

        expect(res.status).toBe(404);
    });
});
