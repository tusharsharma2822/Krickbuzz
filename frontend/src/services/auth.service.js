import api from "./api.js";

import {
    API_ENDPOINTS
} from "../config/constants.js";

export const signup = async (credentials) => {
    const response = await api.post(
        API_ENDPOINTS.AUTH.SIGNUP,
        credentials
    );

    return response.data;
};

export const login = async (credentials) => {
    const response = await api.post(
        API_ENDPOINTS.AUTH.LOGIN,
        credentials
    );

    return response.data;
};

export const getCurrentUser = async (signal) => {
    const response = await api.get(
        API_ENDPOINTS.AUTH.ME,
        { signal }
    );

    return response.data.user;
};