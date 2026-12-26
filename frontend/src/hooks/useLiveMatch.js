import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import * as matchService from "../services/match.service.js";

import {
    createMatchSocket,
    CONNECTION_STATUS
} from "../services/websocket.service.js";

import {
    mergeBalls,
    getLatestSequence
} from "../utils/cricket.js";

import {
    classifySequence,
    requiresSnapshot,
    applyBallToMatch,
    applyCommentaryEvent,
    retainRecentCycles
} from "../utils/liveMatch.js";

import {
    getErrorMessage
} from "../utils/error.js";

const useLiveMatch = (matchId) => {
    const [match, setMatch] = useState(null);
    const [balls, setBalls] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [connectionStatus, setConnectionStatus] =
        useState(CONNECTION_STATUS.IDLE);

    const matchRef = useRef(null);
    const ballsRef = useRef([]);

    const latestSeq = useRef(0);
    const replayTarget = useRef(null);

    const controllerRef = useRef(null);
    const socketRef = useRef(null);

    const mountedRef = useRef(false);
    const subscribersRef = useRef(new Set());

    const subscribe = useCallback((listener) => {
        subscribersRef.current.add(listener);

        return () => {
            subscribersRef.current.delete(listener);
        };
    }, []);

    const publishEvent = useCallback((event) => {
        for (const listener of subscribersRef.current) {
            try {
                listener(event);
            } catch (listenerError) {
                console.error(
                    "Match event listener failed",
                    listenerError
                );
            }
        }
    }, []);

    const fetchSnapshot = useCallback(async (
        since,
        controller
    ) => {
        const { signal } = controller;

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

            if (
                signal.aborted ||
                !mountedRef.current
            ) {
                return false;
            }

            if (
                !matchData ||
                !Array.isArray(ballData) ||
                !Number.isSafeInteger(matchData.lastSeq)
            ) {
                throw new Error(
                    "Invalid match response"
                );
            }

            if (
                matchRef.current &&
                matchData.lastSeq <
                    matchRef.current.lastSeq
            ) {
                throw new Error(
                    "Outdated match snapshot"
                );
            }

            const visibleBalls = ballData.filter(
                ball => ball.seq <= matchData.lastSeq
            );

            const merged = mergeBalls(
                since === 0 ? [] : ballsRef.current,
                visibleBalls
            );

            const nextBalls = retainRecentCycles(
                merged,
                matchData.cycle
            );

            matchRef.current = matchData;
            ballsRef.current = nextBalls;

            latestSeq.current = Math.max(
                since,
                getLatestSequence(visibleBalls)
            );

            setMatch(matchData);
            setBalls(nextBalls);
            setError("");

            return true;

        } catch (requestError) {
            if (
                !signal.aborted &&
                mountedRef.current
            ) {
                setError(
                    getErrorMessage(requestError)
                );
            }

            return false;

        } finally {
            if (
                !signal.aborted &&
                mountedRef.current
            ) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [matchId]);

    const startSocket = useCallback(() => {
        socketRef.current?.stop();

        replayTarget.current = null;

        const client = createMatchSocket({
            matchId,

            getSince: () => latestSeq.current,

            onStatus: status => {
                if (!mountedRef.current) return;

                if (
                    status ===
                        CONNECTION_STATUS.CONNECTING ||
                    status ===
                        CONNECTION_STATUS.RECONNECTING
                ) {
                    replayTarget.current = null;
                }

                setConnectionStatus(status);
            },

            onEvent: event => {
                if (!mountedRef.current) return;

                if (event.type === "connected") {
                    if (
                        !Number.isSafeInteger(
                            event.latestSeq
                        ) ||
                        event.latestSeq <
                            latestSeq.current
                    ) {
                        client.reconnect();
                        return;
                    }

                    replayTarget.current =
                        event.latestSeq;

                    if (
                        latestSeq.current >=
                        replayTarget.current
                    ) {
                        client.markSynchronized();
                    }

                    return;
                }

                if (event.type === "ball") {
                    const classification =
                        classifySequence(
                            latestSeq.current,
                            event.seq
                        );

                    if (
                        classification === "invalid" ||
                        classification === "duplicate"
                    ) {
                        return;
                    }

                    if (classification === "gap") {
                        client.reconnect();
                        return;
                    }

                    const currentMatch =
                        matchRef.current;

                    const alreadyInSnapshot =
                        currentMatch &&
                        event.seq <= currentMatch.lastSeq;

                    if (
                        !alreadyInSnapshot &&
                        requiresSnapshot(
                            currentMatch,
                            event
                        )
                    ) {
                        client.stop();

                        controllerRef.current?.abort();

                        const controller =
                            new AbortController();

                        controllerRef.current =
                            controller;

                        const synchronize = async () => {
                            const success =
                                await fetchSnapshot(
                                    latestSeq.current,
                                    controller
                                );

                            if (
                                controller.signal.aborted ||
                                !mountedRef.current
                            ) {
                                return;
                            }

                            if (success) {
                                replayTarget.current = null;
                                client.start();
                            } else {
                                client.start();
                                client.reconnect();
                            }
                        };

                        void synchronize();

                        return;
                    }

                    const nextMatch =
                        applyBallToMatch(
                            currentMatch,
                            event
                        );

                    const nextBalls =
                        retainRecentCycles(
                            mergeBalls(
                                ballsRef.current,
                                [event]
                            ),
                            nextMatch?.cycle
                        );

                    latestSeq.current = event.seq;

                    matchRef.current = nextMatch;
                    ballsRef.current = nextBalls;

                    setMatch(nextMatch);
                    setBalls(nextBalls);

                    if (
                        replayTarget.current !== null &&
                        latestSeq.current >=
                            replayTarget.current
                    ) {
                        client.markSynchronized();
                    }

                    publishEvent(event);

                    return;
                }

                if (event.type === "commentary") {
                    const nextBalls =
                        applyCommentaryEvent(
                            ballsRef.current,
                            event
                        );

                    ballsRef.current = nextBalls;

                    setBalls(nextBalls);
                }

                publishEvent(event);
            }
        });

        socketRef.current = client;

        client.start();

    }, [
        matchId,
        fetchSnapshot,
        publishEvent
    ]);

    const loadMatch = useCallback(async (
        since,
        controller
    ) => {
        const success = await fetchSnapshot(
            since,
            controller
        );

        if (
            success &&
            !controller.signal.aborted &&
            mountedRef.current
        ) {
            startSocket();
        }
    }, [fetchSnapshot, startSocket]);

    useEffect(() => {
        mountedRef.current = true;

        latestSeq.current = 0;
        replayTarget.current = null;

        matchRef.current = null;
        ballsRef.current = [];

        const controller =
            new AbortController();

        controllerRef.current = controller;

        const initialize = async () => {
            await Promise.resolve();

            if (controller.signal.aborted) {
                return;
            }

            await loadMatch(0, controller);
        };

        void initialize();

        return () => {
            mountedRef.current = false;

            controllerRef.current?.abort();
            socketRef.current?.stop();

            socketRef.current = null;
        };
    }, [loadMatch]);

    const refresh = useCallback(() => {
        socketRef.current?.stop();
        controllerRef.current?.abort();

        const controller =
            new AbortController();

        controllerRef.current = controller;

        setRefreshing(true);
        setError("");

        const refreshSnapshot = async () => {
            await fetchSnapshot(
                latestSeq.current,
                controller
            );

            if (
                !controller.signal.aborted &&
                mountedRef.current &&
                matchRef.current
            ) {
                startSocket();
            }
        };

        void refreshSnapshot();

    }, [fetchSnapshot, startSocket]);

    const retry = useCallback(() => {
        socketRef.current?.stop();
        controllerRef.current?.abort();

        const controller =
            new AbortController();

        controllerRef.current = controller;

        latestSeq.current = 0;

        setLoading(true);
        setRefreshing(false);
        setError("");

        void loadMatch(0, controller);

    }, [loadMatch]);

    return {
        match,
        balls,
        loading,
        refreshing,
        error,

        connectionStatus,
        subscribe,

        refresh,
        retry
    };
};

export default useLiveMatch;