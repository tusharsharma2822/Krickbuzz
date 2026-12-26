import api from "./api.js";
import { API_ENDPOINTS } from "../config/constants.js";

export const checkHealth = async (signal) => {
    const response = await api.get(
        API_ENDPOINTS.HEALTH,
        { signal }
    );

    return response.data;
};