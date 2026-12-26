import {
    describe,
    it,
    expect
} from "vitest";

import {
    validateLogin,
    validateSignup
} from "../features/auth/validators/auth.validator.js";

const validLogin = {
    email: "fan@example.com",
    password: "Password123"
};

const validSignup = {
    name: "Cricket Fan",
    email: "fan@example.com",
    password: "Password123",
    confirmPassword: "Password123"
};

describe("Authentication validators", () => {
    it("accepts valid login credentials", () => {
        expect(validateLogin(validLogin)).toEqual({});
    });

    it("rejects invalid email", () => {
        expect(
            validateLogin({
                ...validLogin,
                email: "invalid-email"
            }).email
        ).toBeDefined();
    });

    it("rejects empty login password", () => {
        expect(
            validateLogin({
                ...validLogin,
                password: ""
            }).password
        ).toBeDefined();
    });

    it("accepts valid signup credentials", () => {
        expect(validateSignup(validSignup)).toEqual({});
    });

    it("rejects invalid name", () => {
        expect(
            validateSignup({
                ...validSignup,
                name: "A"
            }).name
        ).toBeDefined();
    });

    it("rejects short password", () => {
        expect(
            validateSignup({
                ...validSignup,
                password: "123"
            }).password
        ).toBeDefined();
    });

    it("rejects mismatched passwords", () => {
        expect(
            validateSignup({
                ...validSignup,
                confirmPassword: "Different123"
            }).confirmPassword
        ).toBeDefined();
    });

    it("rejects passwords exceeding 72 bytes", () => {
        expect(
            validateSignup({
                ...validSignup,
                password: "a".repeat(73)
            }).password
        ).toBeDefined();
    });
});