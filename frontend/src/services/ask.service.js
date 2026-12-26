import api from "./api.js";

export const askMatch = async (
    matchId,
    question,
    signal
) => {
    const response = await api.post(
        `/matches/${encodeURIComponent(matchId)}/ask`,
        { question },
        { signal }
    );

    return response.data.answer;
};