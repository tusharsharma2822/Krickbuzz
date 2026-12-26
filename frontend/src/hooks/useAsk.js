import {
    useState,
    useEffect,
    useRef
} from "react";

import * as askService from
    "../services/ask.service.js";

import {
    validateQuestion,
    appendConversation,
    getAskError
} from "../utils/ask.js";

const useAsk = (matchId) => {
    const [state, setState] = useState({
        matchId: null,
        conversation: [],
        loading: false,
        pendingQuestion: "",
        error: ""
    });

    const controllerRef = useRef(null);
    const generationRef = useRef(0);
    const requestIdRef = useRef(0);
    const busyRef = useRef(false);

    useEffect(() => {
        generationRef.current++;
        busyRef.current = false;

        return () => {
            generationRef.current++;
            controllerRef.current?.abort();
            busyRef.current = false;
        };
    }, [matchId]);

    const ask = async (question) => {
        if (!matchId || busyRef.current) {
            return false;
        }

        const validationError =
            validateQuestion(question);

        if (validationError) {
            setState(previous => ({
                matchId,

                conversation:
                    previous.matchId === matchId
                        ? previous.conversation
                        : [],

                loading: false,
                pendingQuestion: "",
                error: validationError
            }));

            return false;
        }

        const normalizedQuestion =
            question.trim();

        const generation =
            generationRef.current;

        const controller =
            new AbortController();

        controllerRef.current = controller;
        busyRef.current = true;

        setState(previous => ({
            matchId,

            conversation:
                previous.matchId === matchId
                    ? previous.conversation
                    : [],

            loading: true,
            pendingQuestion: normalizedQuestion,
            error: ""
        }));

        try {
            const answer =
                await askService.askMatch(
                    matchId,
                    normalizedQuestion,
                    controller.signal
                );

            if (
                controller.signal.aborted ||
                generation !== generationRef.current
            ) {
                return false;
            }

            if (
                typeof answer !== "string" ||
                !answer.trim()
            ) {
                throw new Error(
                    "Invalid answer response"
                );
            }

            const item = {
                id: ++requestIdRef.current,
                question: normalizedQuestion,
                answer: answer.trim()
            };

            setState(previous => ({
                matchId,

                conversation: appendConversation(
                    previous.matchId === matchId
                        ? previous.conversation
                        : [],
                    item
                ),

                loading: false,
                pendingQuestion: "",
                error: ""
            }));

            return true;

        } catch (error) {
            if (
                controller.signal.aborted ||
                generation !== generationRef.current
            ) {
                return false;
            }

            setState(previous => ({
                ...previous,
                loading: false,
                pendingQuestion: "",
                error: getAskError(error)
            }));

            return false;

        } finally {
            if (
                generation === generationRef.current
            ) {
                busyRef.current = false;
            }
        }
    };

    const clearConversation = () => {
        generationRef.current++;
        controllerRef.current?.abort();
        busyRef.current = false;

        setState({
            matchId,
            conversation: [],
            loading: false,
            pendingQuestion: "",
            error: ""
        });
    };

    const isCurrentMatch =
        state.matchId === matchId;

    return {
        conversation: isCurrentMatch
            ? state.conversation
            : [],

        loading: isCurrentMatch &&
            state.loading,

        pendingQuestion: isCurrentMatch
            ? state.pendingQuestion
            : "",

        error: isCurrentMatch
            ? state.error
            : "",

        ask,
        clearConversation
    };
};

export default useAsk;