import api from "./api.js";

export const getChatMessages = async (
    matchId,
    signal
) => {
    const response = await api.get(
        `/matches/${encodeURIComponent(matchId)}/chat`,
        {
            params: {
                limit: 50
            },
            signal
        }
    );

    return response.data.messages;
};

export const sendChatMessage = async (
    matchId,
    text
) => {
    const response = await api.post(
        `/matches/${encodeURIComponent(matchId)}/chat`,
        { text }
    );

    return response.data.message;
};