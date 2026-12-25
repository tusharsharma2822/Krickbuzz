
import {
    describe,
    it,
    expect
} from "vitest";

import * as chatValidator
    from "../../validators/chat.validator.js";

describe("Phase 9 - Chat Validation", () => {

    it("should accept a valid message", () => {

        const result =
            chatValidator.chatSchema.safeParse({

                text: "India will win!"
            });

        expect(result.success).toBe(true);
    });

    it("should trim message whitespace", () => {

        const result =
            chatValidator.chatSchema.parse({

                text: "  Great shot!  "
            });

        expect(result.text).toBe("Great shot!");
    });

    it("should reject an empty message", () => {

        const result =
            chatValidator.chatSchema.safeParse({

                text: ""
            });

        expect(result.success).toBe(false);
    });

    it("should reject whitespace-only messages", () => {

        const result =
            chatValidator.chatSchema.safeParse({

                text: "    "
            });

        expect(result.success).toBe(false);
    });

    it("should accept 500 characters", () => {

        const result =
            chatValidator.chatSchema.safeParse({

                text: "a".repeat(500)
            });

        expect(result.success).toBe(true);
    });

    it("should reject more than 500 characters", () => {

        const result =
            chatValidator.chatSchema.safeParse({

                text: "a".repeat(501)
            });

        expect(result.success).toBe(false);
    });

    it("should reject non-string messages", () => {

        const result =
            chatValidator.chatSchema.safeParse({

                text: 12345
            });

        expect(result.success).toBe(false);
    });

    it("should reject additional fields", () => {

        const result =
            chatValidator.chatSchema.safeParse({

                text: "Hello",

                role: "admin"
            });

        expect(result.success).toBe(false);
    });

    it("should default history limit to 50", () => {

        const result =
            chatValidator.chatHistorySchema.parse({});

        expect(result.limit).toBe(50);
    });

    it("should reject invalid history limits", () => {

        const result =
            chatValidator.chatHistorySchema.safeParse({

                limit: 101
            });

        expect(result.success).toBe(false);
    });
});
