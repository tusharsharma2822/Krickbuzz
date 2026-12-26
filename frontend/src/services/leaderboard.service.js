import api from "./api.js";

export const getLeaderboard = async (
    matchId,
    signal
) => {
    const response = await api.get(
        `/matches/${encodeURIComponent(matchId)}/leaderboard`,
        { signal }
    );

    return response.data.leaderboard;
};