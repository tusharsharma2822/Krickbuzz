import { describe, it, expect } from "vitest";

import * as storage from "../utils/storage.js";

describe("Token Storage", () => {
    it("returns null when token does not exist", () => {
        expect(storage.getToken()).toBeNull();
    });

    it("stores authentication token", () => {
        storage.setToken("sample-jwt-token");

        expect(storage.getToken()).toBe(
            "sample-jwt-token"
        );
    });

    it("removes authentication token", () => {
        storage.setToken("sample-jwt-token");

        storage.removeToken();

        expect(storage.getToken()).toBeNull();
    });
});