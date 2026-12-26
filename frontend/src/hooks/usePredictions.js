import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import * as predictionService from
    "../services/prediction.service.js";

import {
    findExistingPrediction,
    isValidBucket,
    getPredictionError
} from "../utils/prediction.js";

const usePredictions = ({
    matchId,
    user,
    subscribe
}) => {
    const userId = user?.id;

    const enabled = Boolean(
        matchId &&
        userId &&
        user?.role === "fan"
    );

    const scope = enabled
        ? `${matchId}:${userId}`
        : "";

    const [history, setHistory] = useState({
        scope: "",
        items: []
    });

    const [request, setRequest] = useState({
        scope: "",
        loading: false,
        error: ""
    });

    const [submission, setSubmission] = useState({
        scope: "",
        pending: false,
        error: ""
    });

    const controllerRef = useRef(null);
    const generationRef = useRef(0);
    const submittingRef = useRef(false);

    const predictions =
        history.scope === scope
            ? history.items
            : [];

    const loading = enabled && (
        request.scope !== scope ||
        request.loading
    );

    const submitting =
        submission.scope === scope &&
        submission.pending;

    const error =
        submission.scope === scope &&
        submission.error
            ? submission.error
            : request.scope === scope
                ? request.error
                : "";

    const refresh = useCallback(async () => {
        if (!enabled) return;

        controllerRef.current?.abort();

        const controller =
            new AbortController();

        controllerRef.current = controller;

        setRequest({
            scope,
            loading: true,
            error: ""
        });

        try {
            const items =
                await predictionService
                    .getMyPredictions(
                        matchId,
                        controller.signal
                    );

            if (controller.signal.aborted) {
                return;
            }

            if (!Array.isArray(items)) {
                throw new Error(
                    "Invalid prediction response"
                );
            }

            setHistory({
                scope,
                items
            });

            setRequest({
                scope,
                loading: false,
                error: ""
            });

        } catch (requestError) {
            if (controller.signal.aborted) {
                return;
            }

            setRequest({
                scope,
                loading: false,
                error: getPredictionError(
                    requestError
                )
            });
        }
    }, [enabled, matchId, scope]);

    useEffect(() => {
        const generation =
            ++generationRef.current;

        submittingRef.current = false;

        const initialize = async () => {
            await Promise.resolve();

            if (
                generation !==
                generationRef.current
            ) {
                return;
            }

            await refresh();
        };

        void initialize();

        return () => {
            generationRef.current++;
            controllerRef.current?.abort();
            submittingRef.current = false;
        };
    }, [refresh]);

    useEffect(() => {
        if (!enabled) return;

        const unsubscribe =
            typeof subscribe === "function"
                ? subscribe(event => {
                    if (
                        event.type === "leaderboard"
                    ) {
                        void refresh();
                    }
                })
                : null;

        const interval = setInterval(() => {
            if (!submittingRef.current) {
                void refresh();
            }
        }, 15000);

        return () => {
            unsubscribe?.();
            clearInterval(interval);
        };
    }, [enabled, subscribe, refresh]);

    const submit = async (
        target,
        bucket
    ) => {
        if (
            !enabled ||
            !target ||
            !isValidBucket(bucket) ||
            loading ||
            submittingRef.current ||
            findExistingPrediction(
                predictions,
                target
            )
        ) {
            return false;
        }

        const generation =
            generationRef.current;

        submittingRef.current = true;

        controllerRef.current?.abort();

        setSubmission({
            scope,
            pending: true,
            error: ""
        });

        try {
            const prediction =
                await predictionService
                    .submitPrediction(
                        matchId,
                        {
                            innings: target.innings,
                            over: target.over,
                            bucket
                        }
                    );

            if (
                generation !==
                generationRef.current
            ) {
                return false;
            }

            if (prediction) {
                setHistory(previous => ({
                    scope,
                    items: [
                        prediction,
                        ...(
                            previous.scope === scope
                                ? previous.items.filter(
                                    item => !(
                                        item.cycle === prediction.cycle &&
                                        item.innings === prediction.innings &&
                                        item.over === prediction.over
                                    )
                                )
                                : []
                        )
                    ]
                }));
            }

            setSubmission({
                scope,
                pending: false,
                error: ""
            });

            await refresh();

            return true;

        } catch (requestError) {
            if (
                generation !==
                generationRef.current
            ) {
                return false;
            }

            setSubmission({
                scope,
                pending: false,
                error: getPredictionError(
                    requestError
                )
            });

            await refresh();

            return false;

        } finally {
            if (
                generation ===
                generationRef.current
            ) {
                submittingRef.current = false;
            }
        }
    };

    return {
        predictions,
        loading,
        submitting,
        error,
        submit,
        refresh
    };
};

export default usePredictions;