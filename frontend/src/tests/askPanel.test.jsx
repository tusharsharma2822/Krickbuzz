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

import AskPanel from
    "../features/ask/components/AskPanel.jsx";

import * as askService from
    "../services/ask.service.js";

import {
    UNSUPPORTED_ANSWER
} from "../utils/ask.js";

vi.mock("../services/ask.service.js", () => ({
    askMatch: vi.fn()
}));

const answer =
    "Australia are 142/3 after 15.2 overs.";

const renderPanel = () => {
    return render(
        <AskPanel matchId="demo"/>
    );
};

const getInput = () => {
    return screen.getByRole("textbox", {
        name: "Match question"
    });
};

const getAskButton = () => {
    return screen.getByRole("button", {
        name: "Ask question"
    });
};

const enterQuestion = (question) => {
    fireEvent.change(getInput(), {
        target: {
            value: question
        }
    });
};

const submitQuestion = (
    question = "Current score?"
) => {
    enterQuestion(question);
    fireEvent.click(getAskButton());
};

describe("Phase 21 - Ask the Match", () => {

    beforeEach(() => {
        vi.resetAllMocks();

        askService.askMatch
            .mockResolvedValue(answer);
    });

    it("renders Ask the Match heading", () => {
        renderPanel();

        expect(
            screen.getByRole("heading", {
                name: "Ask the Match"
            })
        ).toBeInTheDocument();
    });

    it("renders suggested questions", () => {
        renderPanel();

        expect(
            screen.getByRole("button", {
                name: "What is the current score?"
            })
        ).toBeInTheDocument();
    });

    it("disables empty question submission", () => {
        renderPanel();

        expect(
            getAskButton()
        ).toBeDisabled();

        enterQuestion("   ");

        expect(
            getAskButton()
        ).toBeDisabled();
    });

    it("enforces the character limit", () => {
        renderPanel();

        expect(
            getInput()
        ).toHaveAttribute(
            "maxlength",
            "300"
        );

        enterQuestion("a".repeat(301));

        expect(
            getAskButton()
        ).toBeDisabled();
    });

    it("submits a question", async () => {
        renderPanel();

        submitQuestion();

        expect(
            await screen.findByText(answer)
        ).toBeInTheDocument();

        expect(
            askService.askMatch
        ).toHaveBeenCalledWith(
            "demo",
            "Current score?",
            expect.any(AbortSignal)
        );
    });

    it("submits a suggested question", async () => {
        renderPanel();

        fireEvent.click(
            screen.getByRole("button", {
                name: "What is the current score?"
            })
        );

        await screen.findByText(answer);

        expect(
            askService.askMatch
        ).toHaveBeenCalledWith(
            "demo",
            "What is the current score?",
            expect.any(AbortSignal)
        );
    });

    it("trims question whitespace", async () => {
        renderPanel();

        submitQuestion("  Current score?  ");

        await screen.findByText(answer);

        expect(
            askService.askMatch
        ).toHaveBeenCalledWith(
            "demo",
            "Current score?",
            expect.any(AbortSignal)
        );
    });

    it("shows loading while awaiting an answer", async () => {
        let resolveRequest;

        askService.askMatch
            .mockImplementation(
                () => new Promise(resolve => {
                    resolveRequest = resolve;
                })
            );

        renderPanel();

        submitQuestion();

        expect(
            screen.getByText(
                "Analyzing match data..."
            )
        ).toBeInTheDocument();

        expect(
            getAskButton()
        ).toBeDisabled();

        await act(async () => {
            resolveRequest(answer);
        });

        expect(
            screen.getByText(answer)
        ).toBeInTheDocument();
    });

    it("clears input after successful answer", async () => {
        renderPanel();

        submitQuestion();

        await screen.findByText(answer);

        await waitFor(() => {
            expect(
                getInput()
            ).toHaveValue("");
        });
    });

    it("handles unsupported questions", async () => {
        askService.askMatch
            .mockResolvedValue(
                UNSUPPORTED_ANSWER
            );

        renderPanel();

        submitQuestion(
            "What will the score be tomorrow?"
        );

        expect(
            await screen.findByText(
                UNSUPPORTED_ANSWER
            )
        ).toBeInTheDocument();

        expect(
            screen.getByText(
                /try asking about/i
            )
        ).toBeInTheDocument();
    });

    it("handles rate limiting", async () => {
        askService.askMatch
            .mockRejectedValue({
                response: {
                    status: 429
                }
            });

        renderPanel();

        submitQuestion();

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent(
            /too many questions/i
        );
    });

    it("handles AI service failure", async () => {
        askService.askMatch
            .mockRejectedValue({
                response: {
                    status: 503
                }
            });

        renderPanel();

        submitQuestion();

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent(
            /temporarily unavailable/i
        );

        expect(
            getInput()
        ).toHaveValue(
            "Current score?"
        );
    });

    it("retains multiple questions and answers", async () => {
        askService.askMatch
            .mockResolvedValueOnce(answer)
            .mockResolvedValueOnce(
                "The current run rate is 9.26."
            );

        renderPanel();

        submitQuestion();

        await screen.findByText(answer);

        await waitFor(() => {
            expect(getInput()).toHaveValue("");
        });

        submitQuestion("Current run rate?");

        expect(
            await screen.findByText(
                "The current run rate is 9.26."
            )
        ).toBeInTheDocument();

        expect(
            screen.getByText(answer)
        ).toBeInTheDocument();
    });

    it("clears conversation history", async () => {
        renderPanel();

        submitQuestion();

        await screen.findByText(answer);

        fireEvent.click(
            screen.getByRole("button", {
                name: "Clear conversation"
            })
        );

        expect(
            screen.queryByText(answer)
        ).not.toBeInTheDocument();

        expect(
            screen.getByText(
                "Suggested questions"
            )
        ).toBeInTheDocument();
    });
});