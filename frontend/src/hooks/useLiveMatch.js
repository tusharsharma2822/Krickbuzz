import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import * as matchService from "../services/match.service.js";

import {
    mergeBalls,
    getLatestSequence
} from "../utils/cricket.js";

import {
    getErrorMessage
} from "../utils/error.js";

const useLiveMatch = (matchId) => {
    const [match, setMatch] = useState(null);
    const [balls, setBalls] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const latestSeq = useRef(0);
    const controllerRef = useRef(null);

    const fetchMatch = useCallback(async (
        since,
        controller
    ) => {
        const { signal } = controller;

        if (signal.aborted) return;

        try {
            const [matchData, ballData] =
                await Promise.all([
                    matchService.getMatchById(
                        matchId,
                        signal
                    ),
                    matchService.getMatchBalls(
                        matchId,
                        since,
                        signal
                    )
                ]);

            if (signal.aborted) return;

            if (
                !matchData ||
                !Array.isArray(ballData)
            ) {
                throw new Error(
                    "Invalid match response"
                );
            }

            const visibleBalls = ballData.filter(
                ball => ball.seq <= matchData.lastSeq
            );

            setMatch(matchData);

            setBalls(previous =>
                mergeBalls(
                    since === 0 ? [] : previous,
                    visibleBalls
                )
            );

            latestSeq.current = Math.max(
                since,
                getLatestSequence(visibleBalls)
            );

            setError("");

        } catch (requestError) {
            if (signal.aborted) return;

            setError(
                getErrorMessage(requestError)
            );

        } finally {
            if (!signal.aborted) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [matchId]);

    useEffect(() => {
        const controller = new AbortController();

        controllerRef.current = controller;
        latestSeq.current = 0;

        const initializeMatch = async () => {
            await Promise.resolve();

            if (controller.signal.aborted) {
                return;
            }

            await fetchMatch(0, controller);
        };

        void initializeMatch();

        return () => {
            controllerRef.current?.abort();
        };
    }, [fetchMatch]);

    const refresh = useCallback(() => {
        controllerRef.current?.abort();

        const controller = new AbortController();

        controllerRef.current = controller;

        setRefreshing(true);
        setError("");

        void fetchMatch(
            latestSeq.current,
            controller
        );
    }, [fetchMatch]);

    const retry = useCallback(() => {
        controllerRef.current?.abort();

        const controller = new AbortController();

        controllerRef.current = controller;

        setLoading(true);
        setRefreshing(false);
        setError("");

        latestSeq.current = 0;

        void fetchMatch(0, controller);
    }, [fetchMatch]);

    return {
        match,
        balls,
        loading,
        refreshing,
        error,
        refresh,
        retry
    };
};

export default useLiveMatch;