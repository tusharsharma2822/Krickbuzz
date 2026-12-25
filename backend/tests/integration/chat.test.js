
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

import User from "../../models/user.model.js";
import Match from "../../models/match.model.js";
import Chat from "../../models/chat.model.js";

import ApiError from "../../utils/ApiError.js";

import * as jwtUtils
    from "../../utils/jwt.js";

import * as demoService
    from "../../services/demo.service.js";

import * as moderationService
    from "../../services/moderation.service.js";

import * as chatRateLimitService
    from "../../services/chatRateLimit.service.js";

import * as realtimeService
    from "../../services/realtime.service.js";

vi.mock(
    "../../services/moderation.service.js",
    () => ({
        moderateMessage: vi.fn()
    })
);

vi.mock(
    "../../services/chatRateLimit.service.js",
    () => ({
        checkChatRateLimit: vi.fn()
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
    "mongodb://127.0.0.1:27017/krikbuzz_chat_test";

const BASE_URL = "/matches/demo/chat";

let fan;
let fanToken;
let adminToken;

const sendMessage = (
    text = "Great shot!",
    token = fanToken
) => {

    return request(app)

        .post(BASE_URL)

        .set(
            "Authorization",
            `Bearer ${token}`
        )

        .send({ text });
};

beforeAll(async () => {

    await mongoose.connect(TEST_DB_URI);

    if (
        mongoose.connection.name !==
        "krikbuzz_chat_test"
    ) {

        throw new Error(
            "Unsafe test database configuration"
        );
    }

    await User.deleteMany({});

    await User.createIndexes();

    await Match.createIndexes();

    await Chat.createIndexes();

    fan = await User.create({

        name: "Chat Fan",

        email: "chatfan@example.com",

        password: "unused-test-password",

        role: "fan"
    });

    const admin = await User.create({

        name: "Chat Admin",

        email: "chatadmin@example.com",

        password: "unused-test-password",

        role: "admin"
    });

    fanToken =
        jwtUtils.generateToken(fan);

    adminToken =
        jwtUtils.generateToken(admin);

}, 30000);

beforeEach(async () => {

    vi.resetAllMocks();

    moderationService.moderateMessage
        .mockResolvedValue({

            approved: true,

            reason: "Safe message"
        });

    chatRateLimitService.checkChatRateLimit
        .mockResolvedValue(true);

    await Chat.deleteMany({});

    await Match.deleteMany({});

    await demoService.initializeDemoMatch();
});

afterAll(async () => {

    try {

        if (

            mongoose.connection.readyState === 1 &&

            mongoose.connection.name ===
                "krikbuzz_chat_test"

        ) {

            await Chat.deleteMany({});

            await Match.deleteMany({});

            await User.deleteMany({});
        }

    } finally {

        await mongoose.disconnect();
    }

}, 30000);

describe("Phase 9 - Chat Integration", () => {

    it("should send an approved chat message", async () => {

        const res = await sendMessage();

        expect(res.status).toBe(201);

        expect(
            res.body.message.text
        ).toBe("Great shot!");
    });

    it("should persist approved messages", async () => {

        await sendMessage();

        const message = await Chat.findOne({

            matchId: "demo"
        });

        expect(message).not.toBeNull();

        expect(
            message.userId.toString()
        ).toBe(fan._id.toString());
    });

    it("should reject unauthenticated messages", async () => {

        const res = await request(app)

            .post(BASE_URL)

            .send({
                text: "Hello"
            });

        expect(res.status).toBe(401);
    });

    it("should reject admin messages", async () => {

        const res = await sendMessage(

            "Hello",

            adminToken
        );

        expect(res.status).toBe(403);
    });

    it("should reject invalid JWT", async () => {

        const res = await sendMessage(

            "Hello",

            "invalid-token"
        );

        expect(res.status).toBe(401);
    });

    it("should reject empty messages", async () => {

        const res = await sendMessage("");

        expect(res.status).toBe(400);
    });

    it("should reject oversized messages", async () => {

        const res = await sendMessage(

            "a".repeat(501)
        );

        expect(res.status).toBe(400);
    });

    it("should reject abusive messages", async () => {

        moderationService.moderateMessage
            .mockResolvedValueOnce({

                approved: false,

                reason: "Abusive message"
            });

        const res = await sendMessage(

            "Mock abusive message"
        );

        expect(res.status).toBe(422);
    });

    it("should not persist rejected messages", async () => {

        moderationService.moderateMessage
            .mockResolvedValueOnce({

                approved: false,

                reason: "Rejected"
            });

        await sendMessage();

        expect(
            await Chat.countDocuments({})
        ).toBe(0);
    });

    it("should not broadcast rejected messages", async () => {

        moderationService.moderateMessage
            .mockResolvedValueOnce({

                approved: false,

                reason: "Rejected"
            });

        await sendMessage();

        expect(

            realtimeService.publishEvent

        ).not.toHaveBeenCalled();
    });

    it("should broadcast approved messages", async () => {

        const res = await sendMessage();

        expect(

            realtimeService.publishEvent

        ).toHaveBeenCalledWith(

            "demo",

            expect.objectContaining({

                type: "chat",

                matchId: "demo",

                message: expect.objectContaining({

                    id: res.body.message.id,

                    text: "Great shot!"
                })
            })
        );
    });

    it("should persist messages before broadcasting", async () => {

        realtimeService.publishEvent
            .mockImplementation(() => {});

        const res = await sendMessage();

        expect(res.status).toBe(201);

        const message = await Chat.findById(

            res.body.message.id
        );

        expect(message).not.toBeNull();

        expect(

            realtimeService.publishEvent

        ).toHaveBeenCalledTimes(1);
    });

    it("should reject requests exceeding rate limit", async () => {

        chatRateLimitService.checkChatRateLimit
            .mockResolvedValueOnce(false);

        const res = await sendMessage();

        expect(res.status).toBe(429);

        expect(

            moderationService.moderateMessage

        ).not.toHaveBeenCalled();
    });

    it("should return chat history", async () => {

        await sendMessage("First message");

        await sendMessage("Second message");

        const res = await request(app)

            .get(BASE_URL);

        expect(res.status).toBe(200);

        expect(
            res.body.messages
        ).toHaveLength(2);

        expect(
            res.body.messages[0].text
        ).toBe("First message");
    });

    it("should respect chat history limit", async () => {

        await sendMessage("First message");

        await sendMessage("Second message");

        const res = await request(app)

            .get(`${BASE_URL}?limit=1`);

        expect(res.status).toBe(200);

        expect(
            res.body.messages
        ).toHaveLength(1);

        expect(
            res.body.messages[0].text
        ).toBe("Second message");
    });

    it("should reject messages for unknown matches", async () => {

        const res = await request(app)

            .post("/matches/unknown/chat")

            .set(
                "Authorization",
                `Bearer ${fanToken}`
            )

            .send({
                text: "Hello"
            });

        expect(res.status).toBe(404);
    });

    it("should fail closed when AI moderation fails", async () => {

        moderationService.moderateMessage
            .mockRejectedValueOnce(

                new ApiError(
                    503,
                    "Moderation unavailable"
                )
            );

        const res = await sendMessage();

        expect(res.status).toBe(503);

        expect(
            await Chat.countDocuments({})
        ).toBe(0);

        expect(

            realtimeService.publishEvent

        ).not.toHaveBeenCalled();
    });

    it("should fail closed when Redis is unavailable", async () => {

        chatRateLimitService.checkChatRateLimit
            .mockRejectedValueOnce(

                new Error("Redis unavailable")
            );

        const res = await sendMessage();

        expect(res.status).toBe(503);

        expect(

            moderationService.moderateMessage

        ).not.toHaveBeenCalled();
    });

    it("should not expose private user information", async () => {

        const res = await sendMessage();

        expect(
            res.body.message
        ).not.toHaveProperty("password");

        expect(
            res.body.message
        ).not.toHaveProperty("email");

        expect(
            res.body.message
        ).not.toHaveProperty("token");
    });

    it("should reject invalid chat history limits", async () => {

        const res = await request(app)

            .get(`${BASE_URL}?limit=101`);

        expect(res.status).toBe(400);
    });
});
