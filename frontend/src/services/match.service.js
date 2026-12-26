import api from "./api.js";
import { API_ENDPOINTS } from "../config/constants.js";

export const getMatches = async (signal) => {
    const response = await api.get(
        API_ENDPOINTS.MATCHES,
        { signal }
    );

    return response.data.matches;
};

export const getMatch = async (matchId, signal) => {
    const response = await api.get(
        `${API_ENDPOINTS.MATCHES}/${encodeURIComponent(matchId)}`,
        { signal }
    );

    return response.data.match;
};