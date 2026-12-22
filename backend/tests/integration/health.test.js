import {
    describe,
    it,
    expect
} from "vitest";

import request from "supertest";

import app from "../../app.js";
import { env } from "../../config/env.js";

describe("Phase 3 - Backend Foundation", () => {

    it("should return HTTP 200", async () => {

        const res = await request(app)
            .get("/api/health");

        expect(res.status).toBe(200);

    });

    it("should return exact health API contract", async () => {

        const res = await request(app)
            .get("/api/health");

        expect(res.body).toEqual({
            status: "ok"
        });

    });

    it("should return JSON content type", async () => {

        const res = await request(app)
            .get("/api/health");

        expect(res.headers["content-type"])
            .toMatch(/application\/json/);

    });

    it("should return 404 for invalid routes", async () => {

        const res = await request(app)
            .get("/api/invalid");

        expect(res.status).toBe(404);

    });

    it("should include Helmet security headers", async () => {

        const res = await request(app)
            .get("/api/health");

        expect(res.headers["x-content-type-options"])
            .toBe("nosniff");

    });

    it("should hide Express framework information", async () => {

        const res = await request(app)
            .get("/api/health");

        expect(res.headers["x-powered-by"])
            .toBeUndefined();

    });

    it("should allow configured frontend origin", async () => {

        const origin = env.CLIENT_URL;

        const res = await request(app)
            .get("/api/health")
            .set("Origin", origin);

        expect(res.status).toBe(200);

        expect(
            res.headers["access-control-allow-origin"]
        ).toBe(origin);

    });

    it("should reject malformed JSON", async () => {

        const res = await request(app)
            .post("/api/health")
            .set("Content-Type", "application/json")
            .send('{"invalid":');

        expect(res.status).toBe(400);

    });

});