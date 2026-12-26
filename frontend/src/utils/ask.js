export const MAX_QUESTION_LENGTH = 300;

export const MAX_CONVERSATION_ITEMS = 20;

export const UNSUPPORTED_ANSWER =
    "I don't have enough match data to answer that question.";

export const SUGGESTED_QUESTIONS = [
    "What is the current score?",
    "What is the current run rate?",
    "How many wickets have fallen?",
    "How many runs are needed to win?"
];

export const validateQuestion = (question) => {
    if (
        typeof question !== "string" ||
        !question.trim()
    ) {
        return "Question cannot be empty.";
    }

    if (
        question.trim().length >
        MAX_QUESTION_LENGTH
    ) {
        return "Question cannot exceed 300 characters.";
    }

    return "";
};

export const isUnsupportedAnswer = (answer) => {
    return typeof answer === "string" &&
        answer.trim().toLowerCase() ===
        UNSUPPORTED_ANSWER.toLowerCase();
};

export const getAskError = (error) => {
    const status = error.response?.status;

    switch (status) {
        case 400:
            return "Invalid question. Please check your input.";

        case 404:
            return "Match not found.";

        case 429:
            return "Too many questions. Please wait before asking again.";

        case 503:
            return "AI service is temporarily unavailable. Please try again.";

        default:
            if (error.code === "ECONNABORTED") {
                return "The answer took too long. Please try again.";
            }

            return "Unable to answer your question. Please try again.";
    }
};

export const appendConversation = (
    existing = [],
    item
) => {
    return [
        ...existing,
        item
    ].slice(-MAX_CONVERSATION_ITEMS);
};