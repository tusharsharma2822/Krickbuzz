import {
    describe,
    it,
    expect,
    beforeAll,
    afterAll
} from "vitest";

import express from "express";
import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import app from "../../app.js";
import User from "../../models/user.model.js";

import * as authMiddleware from "../../middleware/auth.middleware.js";
import * as errorMiddleware from "../../middleware/error.middleware.js";
import * as jwtUtils from "../../utils/jwt.js";

const TEST_DB_URI =
    "mongodb://127.0.0.1:27017/krikbuzz_live_test";

const AUTH_BASE_URL = "/auth";

const fanData = {
    name: "Test Fan",
    email: "testfan@example.com",
    password: "TestFan@123"
};

const adminData = {
    name: "Test Admin",
    email: "testadmin@example.com",
    password: "TestAdmin@123"
};

let fanToken;
let adminToken;

// Test application for role-based authorization

const roleTestApp = express();

roleTestApp.get(
    "/admin",
    authMiddleware.authenticate,
    authMiddleware.authorize("admin"),
    (req, res) => {
        res.status(200).json({
            status: "ok"
        });
    }
);

roleTestApp.use(errorMiddleware.errorHandler);

// Database setup

beforeAll(async () => {

    await mongoose.connect(TEST_DB_URI);

    if (
        mongoose.connection.name !== "krikbuzz_live_test"
    ) {
        throw new Error(
            "Unsafe test database configuration"
        );
    }

    await User.deleteMany({});

    await User.createIndexes();

    const admin = await User.create({
        name: adminData.name,
        email: adminData.email,
        password: await bcrypt.hash(
            adminData.password,
            12
        ),
        role: "admin"
    });

    adminToken = jwtUtils.generateToken(admin);

}, 30000);

// Database cleanup

afterAll(async () => {

    try {

        if (
            mongoose.connection.readyState === 1 &&
            mongoose.connection.name === "krikbuzz_live_test"
        ) {
            await User.deleteMany({});
        }

    } finally {

        await mongoose.disconnect();

    }

}, 30000);

// Phase 4 - Authentication Testing

describe("Phase 4 - Authentication", () => {

    // Test 1 - Fan Registration

    it("should register a new fan", async () => {

        const res = await request(app)
            .post(`${AUTH_BASE_URL}/register`)
            .send(fanData);

        expect(res.status).toBe(201);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.role).toBe("fan");
        expect(res.body.user.password).toBeUndefined();

        fanToken = res.body.token;

    });

    // Test 2 - Password Hashing

    it("should store a hashed password", async () => {

        const user = await User.findOne({
            email: fanData.email
        }).select("+password");

        expect(user).not.toBeNull();

        expect(user.password)
            .not.toBe(fanData.password);

        expect(
            await bcrypt.compare(
                fanData.password,
                user.password
            )
        ).toBe(true);

    });

    // Test 3 - Duplicate Registration

    it("should reject duplicate email registration", async () => {

        const res = await request(app)
            .post(`${AUTH_BASE_URL}/register`)
            .send(fanData);

        expect(res.status).toBe(409);

    });

    // Test 4 - Invalid Email

    it("should reject invalid email", async () => {

        const res = await request(app)
            .post(`${AUTH_BASE_URL}/register`)
            .send({
                ...fanData,
                email: "invalid-email"
            });

        expect(res.status).toBe(400);

    });

    // Test 5 - Short Password

    it("should reject short passwords", async () => {

        const res = await request(app)
            .post(`${AUTH_BASE_URL}/register`)
            .send({
                ...fanData,
                email: "short@example.com",
                password: "123"
            });

        expect(res.status).toBe(400);

    });

    // Test 6 - Admin Role Injection

    it("should prevent admin role injection", async () => {

        const res = await request(app)
            .post(`${AUTH_BASE_URL}/register`)
            .send({
                ...fanData,
                email: "fakeadmin@example.com",
                role: "admin"
            });

        expect(res.status).toBe(400);

        const user = await User.findOne({
            email: "fakeadmin@example.com"
        });

        expect(user).toBeNull();

    });

    // Test 7 - Valid Login

    it("should login with valid credentials", async () => {

        const res = await request(app)
            .post(`${AUTH_BASE_URL}/login`)
            .send({
                email: fanData.email,
                password: fanData.password
            });

        expect(res.status).toBe(200);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.password).toBeUndefined();

    });

    // Test 8 - Incorrect Password

    it("should reject incorrect password", async () => {

        const res = await request(app)
            .post(`${AUTH_BASE_URL}/login`)
            .send({
                email: fanData.email,
                password: "WrongPassword"
            });

        expect(res.status).toBe(401);

    });

    // Test 9 - Unknown Email

    it("should reject unknown email", async () => {

        const res = await request(app)
            .post(`${AUTH_BASE_URL}/login`)
            .send({
                email: "unknown@example.com",
                password: "Unknown@123"
            });

        expect(res.status).toBe(401);

    });

    // Test 10 - Authenticated User Details

    it("should return authenticated user details", async () => {

        const res = await request(app)
            .get(`${AUTH_BASE_URL}/me`)
            .set(
                "Authorization",
                `Bearer ${fanToken}`
            );

        expect(res.status).toBe(200);
        expect(res.body.user.email).toBe(fanData.email);
        expect(res.body.user.password).toBeUndefined();

    });

    // Test 11 - Missing Token

    it("should reject requests without token", async () => {

        const res = await request(app)
            .get(`${AUTH_BASE_URL}/me`);

        expect(res.status).toBe(401);

    });

    // Test 12 - Invalid Token

    it("should reject invalid tokens", async () => {

        const res = await request(app)
            .get(`${AUTH_BASE_URL}/me`)
            .set(
                "Authorization",
                "Bearer invalid-token"
            );

        expect(res.status).toBe(401);

    });

    // Test 13 - Admin Login

    it("should allow admin login", async () => {

        const res = await request(app)
            .post(`${AUTH_BASE_URL}/login`)
            .send({
                email: adminData.email,
                password: adminData.password
            });

        expect(res.status).toBe(200);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.role).toBe("admin");

    });

    // Test 14 - Fan Access Denied

    it("should deny fan access to admin routes", async () => {

        const res = await request(roleTestApp)
            .get("/admin")
            .set(
                "Authorization",
                `Bearer ${fanToken}`
            );

        expect(res.status).toBe(403);

    });

    // Test 15 - Admin Access Allowed

    it("should allow admin access to admin routes", async () => {

        const res = await request(roleTestApp)
            .get("/admin")
            .set(
                "Authorization",
                `Bearer ${adminToken}`
            );

        expect(res.status).toBe(200);

    });

});