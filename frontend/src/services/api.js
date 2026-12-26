import axios from "axios";
import { env } from "../config/env.js";
import * as storage from "../utils/storage.js";

const api = axios.create({
    baseURL: env.API_BASE_URL,

    timeout: 60000,

    headers: {
        "Content-Type": "application/json"
    }
});

api.interceptors.request.use(
    (config) => {
        const token = storage.getToken();

        if (token) {
            config.headers.Authorization =
                `Bearer ${token}`;
        }

        return config;
    },

    (error) => {
        return Promise.reject(error);
    }
);

export default api;