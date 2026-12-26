import {
    describe,
    it,
    expect
} from "vitest";

import {
    validateChatMessage,
    mergeChatMessages,
    formatChatTime,
    getChatError,
    getRetryAfter
} from "../utils/chat.js";

const firstMessage = {
    id: "message-1",
    name: "Cap",
    text: "Great shot!",
    createdAt: "2026-12-26T12:00:00.000Z"
};

const secondMessage = {
    id: "message-2",
    name: "Fan",
    text: "What a six!",
    createdAt: "2026-12-26T12:00:01.000Z"
};

describe("Phase 20 - Chat utilities", () => {

    it("accepts valid messages", () => {
        expect(
            validateChatMessage("Great shot!")
        ).toBe("");
    });

    it("rejects empty messages", () => {
        expect(
            validateChatMessage("")
        ).toBe("Message cannot be empty.");
    });

    it("rejects whitespace-only messages", () => {
        expect(
            validateChatMessage("   ")
        ).toBe("Message cannot be empty.");
    });

    it("accepts 500 characters", () => {
        expect(
            validateChatMessage("a".repeat(500))
        ).toBe("");
    });

    it("rejects messages exceeding 500 characters", () => {
        expect(
            validateChatMessage("a".repeat(501))
        ).toBe(
            "Message cannot exceed 500 characters."
        );
    });

    it("merges messages chronologically", () => {
        expect(
            mergeChatMessages(
                [secondMessage],
                [firstMessage]
            )
        ).toEqual([
            firstMessage,
            secondMessage
        ]);
    });

    it("removes duplicate messages", () => {
        expect(
            mergeChatMessages(
                [firstMessage],
                [firstMessage]
            )
        ).toHaveLength(1);
    });

    it("normalizes MongoDB identifiers", () => {
        expect(
            mergeChatMessages([], [
                {
                    _id: "mongo-1",
                    text: "Hello",
                    createdAt:
                        firstMessage.createdAt
                }
            ])[0].id
        ).toBe("mongo-1");
    });

    it("limits retained messages to 100", () => {
        const messages = Array.from(
            { length: 120 },
            (_, index) => ({
                id: `message-${index}`,
                text: `Message ${index}`,
                createdAt: new Date(
                    1700000000000 + index * 1000
                ).toISOString()
            })
        );

        const result =
            mergeChatMessages([], messages);

        expect(result).toHaveLength(100);

        expect(result[0].id)
            .toBe("message-20");
    });

    it("handles invalid timestamps", () => {
        expect(
            formatChatTime("invalid")
        ).toBe("");
    });

    it("handles AI moderation rejection", () => {
        expect(
            getChatError({
                response: {
                    status: 422
                }
            })
        ).toMatch(/rejected by AI moderation/i);
    });

    it("handles rate limiting", () => {
        expect(
            getChatError({
                response: {
                    status: 429
                }
            })
        ).toMatch(/too many messages/i);
    });

    it("handles moderation service failure", () => {
        expect(
            getChatError({
                response: {
                    status: 503
                }
            })
        ).toMatch(/temporarily unavailable/i);
    });

    it("reads retry-after header", () => {
        expect(
            getRetryAfter({
                response: {
                    headers: {
                        "retry-after": "7"
                    }
                }
            })
        ).toBe(7);

        expect(
            getRetryAfter({})
        ).toBe(10);
    });
});