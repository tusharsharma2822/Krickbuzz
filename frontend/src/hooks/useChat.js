import {
    useState,
    useEffect,
    useRef,
    useCallback
} from "react";

import * as chatService from
    "../services/chat.service.js";

import {
    mergeChatMessages,
    validateChatMessage,
    getChatError,
    getRetryAfter
} from "../utils/chat.js";

const useChat = ({
    matchId,
    user,
    subscribe,
    connectionStatus
}) => {
    const [history, setHistory] = useState({
        matchId: null,
        messages: [],
        loading: true,
        error: ""
    });

    const [submission, setSubmission] = useState({
        scope: "",
        sending: false,
        error: ""
    });

    const [cooldown, setCooldown] = useState(0);

    const controllerRef = useRef(null);
    const generationRef = useRef(0);
    const sendingRef = useRef(false);

    const scope =
        `${matchId}:${user?.id || "guest"}`;

    const canSend = Boolean(
        matchId &&
        user?.id &&
        user?.role === "fan"
    );

    const refresh = useCallback(async () => {
        if (!matchId) return;

        controllerRef.current?.abort();

        const controller = new AbortController();

        controllerRef.current = controller;

        setHistory(previous => ({
            matchId,
            messages:
                previous.matchId === matchId
                    ? previous.messages
                    : [],
            loading: true,
            error: ""
        }));

        try {
            const messages =
                await chatService.getChatMessages(
                    matchId,
                    controller.signal
                );

            if (controller.signal.aborted) {
                return;
            }

            if (!Array.isArray(messages)) {
                throw new Error(
                    "Invalid chat response"
                );
            }

            setHistory(previous => ({
                matchId,

                messages: mergeChatMessages(
                    previous.matchId === matchId
                        ? previous.messages
                        : [],
                    messages
                ),

                loading: false,
                error: ""
            }));

        } catch (error) {
            if (controller.signal.aborted) {
                return;
            }

            setHistory(previous => ({
                ...previous,
                loading: false,
                error: getChatError(error)
            }));
        }
    }, [matchId]);

    useEffect(() => {
        generationRef.current++;
        sendingRef.current = false;

        return () => {
            generationRef.current++;
            sendingRef.current = false;
        };
    }, [scope]);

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
                        event.type !== "chat" ||
                        event.matchId !== matchId ||
                        !event.message
                    ) {
                        return;
                    }

                    setHistory(previous => ({
                        matchId,

                        messages: mergeChatMessages(
                            previous.matchId === matchId
                                ? previous.messages
                                : [],
                            [event.message]
                        ),

                        loading: false,
                        error: ""
                    }));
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

    useEffect(() => {
        if (connectionStatus !== "connected") {
            return;
        }

        let active = true;

        const synchronize = async () => {
            await Promise.resolve();

            if (active) {
                await refresh();
            }
        };

        void synchronize();

        return () => {
            active = false;
        };
    }, [connectionStatus, refresh]);

    useEffect(() => {
        if (cooldown <= 0) return;

        const timer = setTimeout(() => {
            setCooldown(previous =>
                Math.max(0, previous - 1)
            );
        }, 1000);

        return () => clearTimeout(timer);
    }, [cooldown]);

    const send = async (text) => {
        if (
            !canSend ||
            sendingRef.current ||
            cooldown > 0
        ) {
            return false;
        }

        const validationError =
            validateChatMessage(text);

        if (validationError) {
            setSubmission({
                scope,
                sending: false,
                error: validationError
            });

            return false;
        }

        const generation =
            generationRef.current;

        sendingRef.current = true;

        setSubmission({
            scope,
            sending: true,
            error: ""
        });

        try {
            const message =
                await chatService.sendChatMessage(
                    matchId,
                    text.trim()
                );

            if (
                generation !==
                generationRef.current
            ) {
                return false;
            }

            if (!message?.id && !message?._id) {
                throw new Error(
                    "Invalid message response"
                );
            }

            setHistory(previous => ({
                matchId,

                messages: mergeChatMessages(
                    previous.matchId === matchId
                        ? previous.messages
                        : [],
                    [message]
                ),

                loading: false,
                error: ""
            }));

            setSubmission({
                scope,
                sending: false,
                error: ""
            });

            return true;

        } catch (error) {
            if (
                generation !==
                generationRef.current
            ) {
                return false;
            }

            if (error.response?.status === 429) {
                setCooldown(
                    getRetryAfter(error)
                );
            }

            setSubmission({
                scope,
                sending: false,
                error: getChatError(error)
            });

            return false;

        } finally {
            if (
                generation ===
                generationRef.current
            ) {
                sendingRef.current = false;
            }
        }
    };

    return {
        messages:
            history.matchId === matchId
                ? history.messages
                : [],

        loading:
            Boolean(matchId) &&
            (
                history.matchId !== matchId ||
                history.loading
            ),

        historyError:
            history.matchId === matchId
                ? history.error
                : "",

        sending:
            submission.scope === scope &&
            submission.sending,

        sendError:
            submission.scope === scope
                ? submission.error
                : "",

        canSend,
        cooldown,
        send,
        refresh
    };
};

export default useChat;