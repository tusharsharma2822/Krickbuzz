import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    render,
    screen,
    waitFor
} from "@testing-library/react";

import {
    MemoryRouter,
    Routes,
    Route
} from "react-router-dom";

import userEvent from "@testing-library/user-event";

import {
    AuthProvider
} from "../context/AuthContext.jsx";

import useAuth from "../hooks/useAuth.js";

import LoginPage from "../pages/LoginPage.jsx";
import SignupPage from "../pages/SignupPage.jsx";

import ProtectedRoute from "../features/auth/components/ProtectedRoute.jsx";

import * as authService from "../services/auth.service.js";
import * as storage from "../utils/storage.js";

vi.mock("../services/auth.service.js", () => ({
    login: vi.fn(),
    signup: vi.fn(),
    getCurrentUser: vi.fn()
}));

vi.mock("react-hot-toast", () => ({
    default: {
        success: vi.fn(),
        error: vi.fn()
    }
}));

const mockUser = {
    id: "user-1",
    name: "Cricket Fan",
    email: "fan@example.com",
    role: "fan"
};

const mockSession = {
    token: "sample-auth-token",
    user: mockUser
};

const TestHome = () => {
    const {
        user,
        loading,
        logout,
        sessionError,
        retrySession
    } = useAuth();

    if (loading) {
        return <p>Checking session</p>;
    }

    return (
        <div>
            <h1>Test Home</h1>

            <p>
                {user ? user.name : "Guest"}
            </p>

            {sessionError && (
                <div role="alert">
                    {sessionError}

                    <button onClick={retrySession}>
                        Retry session
                    </button>
                </div>
            )}

            {user && (
                <button onClick={logout}>
                    Sign out
                </button>
            )}
        </div>
    );
};

const renderAuth = (path = "/login") => {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <AuthProvider>
                <Routes>
                    <Route
                        path="/"
                        element={<TestHome />}
                    />

                    <Route
                        path="/login"
                        element={<LoginPage />}
                    />

                    <Route
                        path="/signup"
                        element={<SignupPage />}
                    />

                    <Route
                        path="/private"
                        element={
                            <ProtectedRoute>
                                <h1>Private page</h1>
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/admin"
                        element={
                            <ProtectedRoute
                                allowedRoles={["admin"]}
                            >
                                <h1>Admin page</h1>
                            </ProtectedRoute>
                        }
                    />
                </Routes>
            </AuthProvider>
        </MemoryRouter>
    );
};

const fillLogin = async () => {
    await userEvent.type(
        screen.getByLabelText("Email address"),
        "fan@example.com"
    );

    await userEvent.type(
        screen.getByLabelText("Password", {
            exact: true
        }),
        "Password123"
    );
};

const fillSignup = async () => {
    await userEvent.type(
        screen.getByLabelText("Full name"),
        "Cricket Fan"
    );

    await fillLogin();

    await userEvent.type(
        screen.getByLabelText("Confirm password"),
        "Password123"
    );
};

describe("Phase 16 - Authentication", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        localStorage.clear();

        authService.login.mockResolvedValue(
            mockSession
        );

        authService.signup.mockResolvedValue(
            mockSession
        );

        authService.getCurrentUser.mockResolvedValue(
            mockUser
        );
    });

    it("renders login page", () => {
        renderAuth();

        expect(
            screen.getByRole("heading", {
                name: "Welcome back"
            })
        ).toBeInTheDocument();
    });

    it("renders signup page", () => {
        renderAuth("/signup");

        expect(
            screen.getByRole("heading", {
                name: "Join the game"
            })
        ).toBeInTheDocument();
    });

    it("validates empty login form", async () => {
        renderAuth();

        await userEvent.click(
            screen.getByRole("button", {
                name: "Sign in"
            })
        );

        expect(
            screen.getByText("Email is required.")
        ).toBeInTheDocument();

        expect(
            authService.login
        ).not.toHaveBeenCalled();
    });

    it("logs in and stores JWT", async () => {
        renderAuth();

        await fillLogin();

        await userEvent.click(
            screen.getByRole("button", {
                name: "Sign in"
            })
        );

        expect(
            await screen.findByText("Cricket Fan")
        ).toBeInTheDocument();

        expect(storage.getToken()).toBe(
            mockSession.token
        );

        expect(authService.login).toHaveBeenCalledWith({
            email: "fan@example.com",
            password: "Password123"
        });
    });

    it("displays invalid credentials error", async () => {
        authService.login.mockRejectedValue({
            response: {
                status: 401,
                data: {
                    message: "Invalid credentials"
                }
            }
        });

        renderAuth();

        await fillLogin();

        await userEvent.click(
            screen.getByRole("button", {
                name: "Sign in"
            })
        );

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent("Invalid credentials");

        expect(storage.getToken()).toBeNull();
    });

    it("creates a new account", async () => {
        renderAuth("/signup");

        await fillSignup();

        await userEvent.click(
            screen.getByRole("button", {
                name: "Create account"
            })
        );

        expect(
            await screen.findByText("Cricket Fan")
        ).toBeInTheDocument();

        expect(authService.signup).toHaveBeenCalledWith({
            name: "Cricket Fan",
            email: "fan@example.com",
            password: "Password123"
        });

        expect(storage.getToken()).toBe(
            mockSession.token
        );
    });

    it("displays duplicate email error", async () => {
        authService.signup.mockRejectedValue({
            response: {
                status: 409,
                data: {
                    message: "Email already exists"
                }
            }
        });

        renderAuth("/signup");

        await fillSignup();

        await userEvent.click(
            screen.getByRole("button", {
                name: "Create account"
            })
        );

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent("Email already exists");
    });

    it("restores an existing session", async () => {
        storage.setToken(mockSession.token);

        renderAuth("/");

        expect(
            await screen.findByText("Cricket Fan")
        ).toBeInTheDocument();

        expect(
            authService.getCurrentUser
        ).toHaveBeenCalled();
    });

    it("removes expired JWT", async () => {
        storage.setToken("expired-token");

        authService.getCurrentUser.mockRejectedValue({
            response: { status: 401 }
        });

        renderAuth("/");

        expect(
            await screen.findByText("Guest")
        ).toBeInTheDocument();

        expect(storage.getToken()).toBeNull();
    });

    it("preserves token on temporary network failure", async () => {
        storage.setToken(mockSession.token);

        authService.getCurrentUser.mockRejectedValue(
            new Error("Network unavailable")
        );

        renderAuth("/");

        expect(
            await screen.findByRole("alert")
        ).toBeInTheDocument();

        expect(storage.getToken()).toBe(
            mockSession.token
        );
    });

    it("logs out and clears JWT", async () => {
        storage.setToken(mockSession.token);

        renderAuth("/");

        await screen.findByText("Cricket Fan");

        await userEvent.click(
            screen.getByRole("button", {
                name: "Sign out"
            })
        );

        expect(
            screen.getByText("Guest")
        ).toBeInTheDocument();

        expect(storage.getToken()).toBeNull();
    });

    it("redirects guest from protected route", async () => {
        renderAuth("/private");

        expect(
            await screen.findByRole("heading", {
                name: "Welcome back"
            })
        ).toBeInTheDocument();
    });

    it("returns user to protected route after login", async () => {
        renderAuth("/private");

        await screen.findByText("Welcome back");

        await fillLogin();

        await userEvent.click(
            screen.getByRole("button", {
                name: "Sign in"
            })
        );

        expect(
            await screen.findByText("Private page")
        ).toBeInTheDocument();
    });

    it("blocks fan from admin route", async () => {
        storage.setToken(mockSession.token);

        renderAuth("/admin");

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent(
            "You do not have permission"
        );
    });

    it("allows admin to access admin route", async () => {
        storage.setToken(mockSession.token);

        authService.getCurrentUser.mockResolvedValue({
            ...mockUser,
            role: "admin"
        });

        renderAuth("/admin");

        expect(
            await screen.findByText("Admin page")
        ).toBeInTheDocument();
    });

    it("toggles password visibility", async () => {
        renderAuth();

        const password = screen.getByLabelText(
            "Password",
            { exact: true }
        );

        expect(password).toHaveAttribute(
            "type",
            "password"
        );

        await userEvent.click(
            screen.getByRole("button", {
                name: "Show password"
            })
        );

        expect(password).toHaveAttribute(
            "type",
            "text"
        );
    });

    it("redirects authenticated user away from login", async () => {
        storage.setToken(mockSession.token);

        renderAuth("/login");

        await waitFor(() => {
            expect(
                screen.getByText("Test Home")
            ).toBeInTheDocument();
        });
    });
});