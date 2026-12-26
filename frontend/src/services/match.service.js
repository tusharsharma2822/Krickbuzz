import api from "./api.js";

import {
    API_ENDPOINTS
} from "../config/constants.js";

export const getMatches = async (signal) => {
    const response = await api.get(
        API_ENDPOINTS.MATCHES,
        { signal }
    );

    return response.data.matches;
};

export const getMatchById = async (
    matchId,
    signal
) => {
    const response = await api.get(
        `${API_ENDPOINTS.MATCHES}/${encodeURIComponent(matchId)}`,
        { signal }
    );

    return response.data.match;
};

export const getMatchBalls = async (
    matchId,
    since = 0,
    signal
) => {
    const response = await api.get(
        `${API_ENDPOINTS.MATCHES}/${encodeURIComponent(matchId)}/balls`,
        {
            params: { since },
            signal
        }
    );

    return response.data.balls;
};