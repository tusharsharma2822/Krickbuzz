import api from "./api.js";

export const submitPrediction = async (
    matchId,
    prediction
) => {
    const response = await api.post(
        `/matches/${encodeURIComponent(matchId)}/predictions`,
        prediction
    );

    return response.data.prediction;
};

export const getMyPredictions = async (
    matchId,
    signal
) => {
    const response = await api.get(
        `/matches/${encodeURIComponent(matchId)}/predictions/me`,
        { signal }
    );

    return response.data.predictions;
};