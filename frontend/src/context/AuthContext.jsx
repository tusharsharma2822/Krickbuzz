import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

import { AuthContext } from "./auth.context.js";

import * as authService from "../services/auth.service.js";
import * as storage from "../utils/storage.js";

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(
        () => Boolean(storage.getToken())
    );

    const [sessionError, setSessionError] = useState("");

    const [attempt, setAttempt] = useState(0);

    const generation = useRef(0);

    useEffect(() => {
        const token = storage.getToken();

        if (!token) return;

        const controller = new AbortController();

        const currentGeneration = generation.current;

        const isActive = () =>
            !controller.signal.aborted &&
            currentGeneration === generation.current;

        const restoreSession = async () => {
            try {
                const currentUser =
                    await authService.getCurrentUser(
                        controller.signal
                    );

                if (!isActive()) return;

                setUser(currentUser);
                setSessionError("");
            } catch (error) {
                if (!isActive()) return;

                const status = error.response?.status;

                if (status === 401 || status === 403) {
                    storage.removeToken();
                    setUser(null);
                    setSessionError("");
                } else {
                    setSessionError(
                        "Unable to restore your session. Please retry."
                    );
                }
            } finally {
                if (isActive()) {
                    setLoading(false);
                }
            }
        };

        restoreSession();

        return () => controller.abort();
    }, [attempt]);

    const saveSession = useCallback((data) => {
        if (!data.token || !data.user) {
            throw new Error(
                "Invalid authentication response"
            );
        }

        generation.current += 1;

        storage.setToken(data.token);

        setUser(data.user);
        setSessionError("");
        setLoading(false);

        return data.user;
    }, []);

    const login = useCallback(async (credentials) => {
        const data = await authService.login(
            credentials
        );

        return saveSession(data);
    }, [saveSession]);

    const signup = useCallback(async (credentials) => {
        const data = await authService.signup(
            credentials
        );

        return saveSession(data);
    }, [saveSession]);

    const logout = useCallback(() => {
        generation.current += 1;

        storage.removeToken();

        setUser(null);
        setSessionError("");
        setLoading(false);
    }, []);

    const retrySession = useCallback(() => {
        if (!storage.getToken()) {
            setUser(null);
            setSessionError("");
            setLoading(false);
            return;
        }

        generation.current += 1;

        setLoading(true);
        setSessionError("");

        setAttempt(previous => previous + 1);
    }, []);

    const value = useMemo(() => ({
        user,
        loading,
        sessionError,

        isAuthenticated: Boolean(user),

        isAdmin: user?.role === "admin",

        isFan: user?.role === "fan",

        login,
        signup,
        logout,
        retrySession
    }), [
        user,
        loading,
        sessionError,
        login,
        signup,
        logout,
        retrySession
    ]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};