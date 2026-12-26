import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    render,
    screen
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";

import App from "../App.jsx";
import * as healthService from "../services/health.service.js";

vi.mock("../services/health.service.js", () => ({
    checkHealth: vi.fn()
}));

const renderApp = (path = "/") => {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <App />
        </MemoryRouter>
    );
};

describe("Phase 14 - Frontend Initialization", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        healthService.checkHealth.mockResolvedValue({
            status: "ok"
        });
    });

    it("renders application name", async () => {
        renderApp();

        expect(
            screen.getByText("Krikbuzz Live")
        ).toBeInTheDocument();

        await screen.findByText("Backend Online");
    });

    it("renders frontend initialization heading", async () => {
        renderApp();

        expect(
            screen.getByText("Frontend initialized")
        ).toBeInTheDocument();

        await screen.findByText("Backend Online");
    });

    it("displays backend online status", async () => {
        renderApp();

        expect(
            await screen.findByText("Backend Online")
        ).toBeInTheDocument();
    });

    it("displays backend unavailable status", async () => {
        healthService.checkHealth.mockRejectedValue(
            new Error("Network error")
        );

        renderApp();

        expect(
            await screen.findByText("Backend Unavailable")
        ).toBeInTheDocument();
    });

    it("displays error message on connection failure", async () => {
        healthService.checkHealth.mockRejectedValue(
            new Error("Network error")
        );

        renderApp();

        expect(
            await screen.findByText(
                "Unable to connect to the server."
            )
        ).toBeInTheDocument();
    });

    it("allows backend connectivity retry", async () => {
        healthService.checkHealth
            .mockRejectedValueOnce(
                new Error("Network error")
            )
            .mockResolvedValueOnce({
                status: "ok"
            });

        renderApp();

        await screen.findByText("Backend Unavailable");

        await userEvent.click(
            screen.getByRole("button", {
                name: "Check Again"
            })
        );

        expect(
            await screen.findByText("Backend Online")
        ).toBeInTheDocument();

        expect(
            healthService.checkHealth
        ).toHaveBeenCalledTimes(2);
    });

    it("renders 404 page for unknown route", () => {
        renderApp("/unknown");

        expect(
            screen.getByText("404")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Page not found")
        ).toBeInTheDocument();
    });

    it("navigates from 404 page to home", async () => {
        renderApp("/unknown");

        await userEvent.click(
            screen.getByRole("link", {
                name: "Back to Home"
            })
        );

        expect(
            await screen.findByText("Frontend initialized")
        ).toBeInTheDocument();

        await screen.findByText("Backend Online");
    });
});