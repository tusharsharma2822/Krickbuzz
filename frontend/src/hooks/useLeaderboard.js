import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import * as leaderboardService from
    "../services/leaderboard.service.js";

import {
    getErrorMessage
} from "../utils/error.js";

const useLeaderboard = (
    matchId,
    subscribe
) => {
    const [state, setState] = useState({
        matchId: null,
        leaderboard: [],
        loading: true,
        error: ""
    });

    const controllerRef = useRef(null);

    const refresh = useCallback(async () => {
        if (!matchId) return;

        controllerRef.current?.abort();

        const controller =
            new AbortController();

        controllerRef.current = controller;

        setState(previous => ({
            matchId,
            leaderboard:
                previous.matchId === matchId
                    ? previous.leaderboard
                    : [],
            loading: true,
            error: ""
        }));

        try {
            const leaderboard =
                await leaderboardService
                    .getLeaderboard(
                        matchId,
                        controller.signal
                    );

            if (controller.signal.aborted) {
                return;
            }

            if (!Array.isArray(leaderboard)) {
                throw new Error(
                    "Invalid leaderboard response"
                );
            }

            setState({
                matchId,
                leaderboard,
                loading: false,
                error: ""
            });

        } catch (requestError) {
            if (controller.signal.aborted) {
                return;
            }

            setState(previous => ({
                ...previous,
                loading: false,
                error: getErrorMessage(
                    requestError
                )
            }));
        }
    }, [matchId]);

    useEffect(() => {
        if (!matchId) return;

        let active = true;

        const initialize = async () => {
            await Promise.resolve();

            if (active) {
                await refresh();
            }
        };

        void initialize();

        const unsubscribe =
            typeof subscribe === "function"
                ? subscribe(event => {
                    if (
                        !active ||
                        event.type !== "leaderboard" ||
                        (
                            event.matchId &&
                            event.matchId !== matchId
                        )
                    ) {
                        return;
                    }

                    if (
                        Array.isArray(event.leaderboard)
                    ) {
                        controllerRef.current?.abort();

                        setState({
                            matchId,
                            leaderboard: event.leaderboard,
                            loading: false,
                            error: ""
                        });
                    } else {
                        void refresh();
                    }
                })
                : null;

        const interval = setInterval(() => {
            void refresh();
        }, 15000);

        return () => {
            active = false;

            unsubscribe?.();

            clearInterval(interval);

            controllerRef.current?.abort();
        };
    }, [matchId, subscribe, refresh]);

    return {
        leaderboard:
            state.matchId === matchId
                ? state.leaderboard
                : [],

        loading:
            Boolean(matchId) &&
            (
                state.matchId !== matchId ||
                state.loading
            ),

        error:
            state.matchId === matchId
                ? state.error
                : "",

        refresh
    };
};

export default useLeaderboard;