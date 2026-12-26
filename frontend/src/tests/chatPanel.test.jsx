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
    fireEvent,
    waitFor,
    act
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";

import ChatPanel from
    "../features/chat/components/ChatPanel.jsx";

import useAuth from "../hooks/useAuth.js";

import * as chatService from
    "../services/chat.service.js";

vi.mock("../hooks/useAuth.js", () => ({
    default: vi.fn()
}));

vi.mock("../services/chat.service.js", () => ({
    getChatMessages: vi.fn(),
    sendChatMessage: vi.fn()
}));

const fan = {
    id: "fan-1",
    name: "CaptainCap",
    role: "fan"
};

const firstMessage = {
    id: "message-1",
    matchId: "demo",
    userId: "fan-2",
    name: "CricketKing",
    text: "What a brilliant six!",
    createdAt: "2026-12-26T12:00:00.000Z"
};

const ownMessage = {
    id: "message-2",
    matchId: "demo",
    userId: "fan-1",
    name: "CaptainCap",
    text: "Great match!",
    createdAt: "2026-12-26T12:00:01.000Z"
};

const renderPanel = (props = {}) => render(
    <MemoryRouter>
        <ChatPanel
            matchId="demo"
            {...props}
        />
    </MemoryRouter>
);

const waitForReady = async () => {
    await screen.findByText(
        firstMessage.text
    );
};

const getInput = () => {
    return screen.getByRole("textbox", {
        name: "Chat message"
    });
};

const getSendButton = () => {
    return screen.getByRole("button", {
        name: "Send message"
    });
};

const enterMessage = (text) => {
    fireEvent.change(getInput(), {
        target: {
            value: text
        }
    });
};

describe("Phase 20 - Fan Chat", () => {

    beforeEach(() => {
        vi.resetAllMocks();

        useAuth.mockReturnValue({
            user: fan
        });

        chatService.getChatMessages
            .mockResolvedValue([
                firstMessage
            ]);

        chatService.sendChatMessage
            .mockResolvedValue(ownMessage);
    });

    it("renders fan chat heading", async () => {
        renderPanel();

        await waitForReady();

        expect(
            screen.getByRole("heading", {
                name: "Fan Chat"
            })
        ).toBeInTheDocument();
    });

    it("loads persistent chat history", async () => {
        renderPanel();

        await waitForReady();

        expect(
            screen.getByText("CricketKing")
        ).toBeInTheDocument();

        expect(
            chatService.getChatMessages
        ).toHaveBeenCalledWith(
            "demo",
            expect.any(AbortSignal)
        );
    });

    it("renders empty chat state", async () => {
        chatService.getChatMessages
            .mockResolvedValue([]);

        renderPanel();

        expect(
            await screen.findByText(
                "No messages yet."
            )
        ).toBeInTheDocument();
    });

    it("allows guests to read chat", async () => {
        useAuth.mockReturnValue({
            user: null
        });

        renderPanel();

        await waitForReady();

        expect(
            screen.getByRole("link", {
                name: "Sign in to chat"
            })
        ).toHaveAttribute("href", "/login");

        expect(
            screen.queryByRole("textbox")
        ).not.toBeInTheDocument();
    });

    it("restricts admin accounts", async () => {
        useAuth.mockReturnValue({
            user: {
                ...fan,
                role: "admin"
            }
        });

        renderPanel();

        await waitForReady();

        expect(
            screen.getByText(
                /fan accounts only/i
            )
        ).toBeInTheDocument();
    });

    it("disables empty message submission", async () => {
        renderPanel();

        await waitForReady();

        expect(
            getSendButton()
        ).toBeDisabled();

        enterMessage("   ");

        expect(
            getSendButton()
        ).toBeDisabled();
    });

    it("enforces message character limit", async () => {
        renderPanel();

        await waitForReady();

        expect(
            getInput()
        ).toHaveAttribute("maxlength", "500");

        enterMessage("a".repeat(501));

        expect(
            getSendButton()
        ).toBeDisabled();
    });

    it("submits approved messages", async () => {
        renderPanel();

        await waitForReady();

        enterMessage("Great match!");

        fireEvent.click(getSendButton());

        expect(
            await screen.findByText("Great match!")
        ).toBeInTheDocument();

        expect(
            chatService.sendChatMessage
        ).toHaveBeenCalledWith(
            "demo",
            "Great match!"
        );

        await waitFor(() => {
            expect(getInput()).toHaveValue("");
        });
    });

    it("trims message whitespace", async () => {
        renderPanel();

        await waitForReady();

        enterMessage("  Great match!  ");

        fireEvent.click(getSendButton());

        await waitFor(() => {
            expect(
                chatService.sendChatMessage
            ).toHaveBeenCalledWith(
                "demo",
                "Great match!"
            );
        });
    });

    it("does not display unapproved pending messages", async () => {
        chatService.sendChatMessage
            .mockImplementation(
                () => new Promise(() => {})
            );

        renderPanel();

        await waitForReady();

        enterMessage("Great match!");

        fireEvent.click(getSendButton());

        expect(
            await screen.findByText(
                "Checking message..."
            )
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Great match!", {
                selector: "p"
            })
        ).not.toBeInTheDocument();

        expect(
            getSendButton()
        ).toBeDisabled();
    });

    it("handles AI moderation rejection", async () => {
        chatService.sendChatMessage
            .mockRejectedValue({
                response: {
                    status: 422
                }
            });

        renderPanel();

        await waitForReady();

        enterMessage("Rejected test message");

        fireEvent.click(getSendButton());

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent(
            /rejected by AI moderation/i
        );

        expect(
            getInput()
        ).toHaveValue(
            "Rejected test message"
        );

        expect(
            screen.queryByText(
                "Rejected test message",
                { selector: "p" }
            )
        ).not.toBeInTheDocument();
    });

    it("handles rate limit cooldown", async () => {
        chatService.sendChatMessage
            .mockRejectedValue({
                response: {
                    status: 429,
                    headers: {
                        "retry-after": "10"
                    }
                }
            });

        renderPanel();

        await waitForReady();

        enterMessage("Great match!");

        fireEvent.click(getSendButton());

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent(
            /too many messages/i
        );

        expect(
            getSendButton()
        ).toBeDisabled();

        expect(
            screen.getByText(
                /please wait \d+s/i
            )
        ).toBeInTheDocument();
    });

    it("handles unavailable moderation service", async () => {
        chatService.sendChatMessage
            .mockRejectedValue({
                response: {
                    status: 503
                }
            });

        renderPanel();

        await waitForReady();

        enterMessage("Great match!");

        fireEvent.click(getSendButton());

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent(
            /temporarily unavailable/i
        );
    });

    it("receives live WebSocket messages", async () => {
        let listener;

        const subscribe = vi.fn(callback => {
            listener = callback;
            return vi.fn();
        });

        renderPanel({ subscribe });

        await waitForReady();

        act(() => {
            listener({
                type: "chat",
                matchId: "demo",
                message: ownMessage
            });
        });

        expect(
            screen.getByText("Great match!")
        ).toBeInTheDocument();
    });

    it("deduplicates REST and WebSocket messages", async () => {
        let listener;

        const subscribe = vi.fn(callback => {
            listener = callback;
            return vi.fn();
        });

        renderPanel({ subscribe });

        await waitForReady();

        enterMessage("Great match!");

        fireEvent.click(getSendButton());

        await screen.findByText("Great match!");

        act(() => {
            listener({
                type: "chat",
                matchId: "demo",
                message: ownMessage
            });
        });

        expect(
            screen.getAllByText("Great match!")
        ).toHaveLength(1);
    });

    it("unsubscribes when chat unmounts", async () => {
        const unsubscribe = vi.fn();

        const subscribe = vi.fn(
            () => unsubscribe
        );

        const { unmount } = renderPanel({
            subscribe
        });

        await waitForReady();

        unmount();

        expect(unsubscribe)
            .toHaveBeenCalledTimes(1);
    });
});