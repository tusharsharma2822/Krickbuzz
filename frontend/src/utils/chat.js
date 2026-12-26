export const MAX_MESSAGE_LENGTH = 500;

export const MAX_VISIBLE_MESSAGES = 100;

export const validateChatMessage = (text) => {
    if (
        typeof text !== "string" ||
        !text.trim()
    ) {
        return "Message cannot be empty.";
    }

    if (text.trim().length > MAX_MESSAGE_LENGTH) {
        return "Message cannot exceed 500 characters.";
    }

    return "";
};

export const mergeChatMessages = (
    existing = [],
    incoming = []
) => {
    const messages = new Map();

    for (const message of [
        ...existing,
        ...incoming
    ]) {
        const id = message?.id || message?._id;

        if (!id) continue;

        messages.set(String(id), {
            ...messages.get(String(id)),
            ...message,
            id: String(id)
        });
    }

    return [...messages.values()]
        .sort((first, second) => {
            const difference =
                new Date(first.createdAt).getTime() -
                new Date(second.createdAt).getTime();

            return difference ||
                first.id.localeCompare(second.id);
        })
        .slice(-MAX_VISIBLE_MESSAGES);
};

export const formatChatTime = (timestamp) => {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
};

export const getChatError = (error) => {
    const status = error.response?.status;

    switch (status) {
        case 400:
            return "Invalid message. Please check your text.";

        case 401:
            return "Please sign in again.";

        case 403:
            return "Only fan accounts can send messages.";

        case 422:
            return "Message rejected by AI moderation. Please keep the conversation respectful.";

        case 429:
            return "Too many messages. Please wait before sending again.";

        case 503:
            return "AI moderation is temporarily unavailable. Please try again.";

        default:
            return "Unable to complete chat request. Please try again.";
    }
};

export const getRetryAfter = (error) => {
    const value =
        error.response?.headers?.["retry-after"];

    const seconds = Number(value);

    return Number.isFinite(seconds) &&
        seconds > 0
        ? Math.ceil(seconds)
        : 10;
};