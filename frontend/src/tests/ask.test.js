import {
    describe,
    it,
    expect
} from "vitest";

import {
    validateQuestion,
    isUnsupportedAnswer,
    getAskError,
    appendConversation,
    UNSUPPORTED_ANSWER
} from "../utils/ask.js";

describe("Phase 21 - Ask utilities", () => {

    it("accepts valid questions", () => {
        expect(
            validateQuestion("Current score?")
        ).toBe("");
    });

    it("rejects empty questions", () => {
        expect(
            validateQuestion("")
        ).toMatch(/cannot be empty/i);
    });

    it("rejects whitespace-only questions", () => {
        expect(
            validateQuestion("   ")
        ).toMatch(/cannot be empty/i);
    });

    it("accepts 300 characters", () => {
        expect(
            validateQuestion("a".repeat(300))
        ).toBe("");
    });

    it("rejects more than 300 characters", () => {
        expect(
            validateQuestion("a".repeat(301))
        ).toMatch(/cannot exceed 300/i);
    });

    it("recognizes unsupported answers", () => {
        expect(
            isUnsupportedAnswer(
                UNSUPPORTED_ANSWER
            )
        ).toBe(true);
    });

    it("recognizes supported answers", () => {
        expect(
            isUnsupportedAnswer(
                "Australia are 142/3."
            )
        ).toBe(false);
    });

    it("handles rate limiting", () => {
        expect(
            getAskError({
                response: {
                    status: 429
                }
            })
        ).toMatch(/too many questions/i);
    });

    it("handles unavailable AI service", () => {
        expect(
            getAskError({
                response: {
                    status: 503
                }
            })
        ).toMatch(/temporarily unavailable/i);
    });

    it("limits conversation to 20 items", () => {
        const existing = Array.from(
            { length: 20 },
            (_, index) => ({
                id: index
            })
        );

        const result = appendConversation(
            existing,
            { id: 20 }
        );

        expect(result).toHaveLength(20);
        expect(result[0].id).toBe(1);
        expect(result[19].id).toBe(20);
    });
});