import {
    useState,
    useEffect,
    useRef
} from "react";

import {
    Sparkles,
    Send,
    LoaderCircle,
    Trash2,
    Info
} from "lucide-react";

import { env } from "../../../config/env.js";

import useAsk from "../../../hooks/useAsk.js";

import {
    MAX_QUESTION_LENGTH,
    SUGGESTED_QUESTIONS,
    isUnsupportedAnswer
} from "../../../utils/ask.js";

const AskPanel = ({
    matchId = env.DEMO_MATCH_ID
}) => {
    const [question, setQuestion] =
        useState("");

    const {
        conversation,
        loading,
        pendingQuestion,
        error,
        ask,
        clearConversation
    } = useAsk(matchId);

    const containerRef = useRef(null);

    useEffect(() => {
        const element = containerRef.current;

        if (element) {
            element.scrollTop =
                element.scrollHeight;
        }
    }, [conversation, pendingQuestion]);

    const submitQuestion = async (value) => {
        if (
            loading ||
            !value.trim() ||
            value.length > MAX_QUESTION_LENGTH
        ) {
            return;
        }

        const success = await ask(value);

        if (success) {
            setQuestion(previous =>
                previous === value
                    ? ""
                    : previous
            );
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        void submitQuestion(question);
    };

    const handleClear = () => {
        clearConversation();
        setQuestion("");
    };

    return (
        <section className="min-w-0 border
            border-slate-200 bg-white p-4">

            <div className="flex items-center
                justify-between gap-2">

                <div className="flex
                    items-center gap-2">

                    <Sparkles
                        size={19}
                        className="text-green-700"
                    />

                    <h2 className="text-base
                        font-bold text-slate-900">

                        Ask the Match
                    </h2>
                </div>

                {conversation.length > 0 && (
                    <button
                        type="button"
                        aria-label="Clear conversation"
                        onClick={handleClear}
                        className="p-2
                            text-slate-500
                            hover:text-red-600"
                    >
                        <Trash2 size={16}/>
                    </button>
                )}
            </div>

            <p className="mt-2 text-xs
                text-slate-500">

                Ask questions about the live match
                and its statistics.
            </p>

            {conversation.length === 0 &&
                !loading && (
                    <div className="mt-4 space-y-2">

                        <p className="text-xs
                            font-semibold
                            text-slate-700">

                            Suggested questions
                        </p>

                        {SUGGESTED_QUESTIONS.map(
                            suggestion => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() =>
                                        void submitQuestion(
                                            suggestion
                                        )
                                    }
                                    className="block w-full
                                        rounded-md border
                                        border-green-100
                                        bg-green-50 px-3
                                        py-2 text-left
                                        text-xs text-green-800
                                        hover:bg-green-100"
                                >
                                    {suggestion}
                                </button>
                            )
                        )}
                    </div>
                )
            }

            {(conversation.length > 0 ||
                loading) && (
                    <div
                        ref={containerRef}
                        role="log"
                        aria-label="Match questions and answers"
                        aria-live="polite"
                        className="my-4 max-h-80
                            space-y-4 overflow-y-auto"
                    >
                        {conversation.map(item => (
                            <div
                                key={item.id}
                                className="space-y-2"
                            >
                                <p className="ml-6
                                    rounded-lg
                                    bg-green-700 px-3
                                    py-2 text-sm
                                    text-white
                                    wrap-break-word">

                                    {item.question}
                                </p>

                                <div className="mr-3
                                    rounded-lg
                                    bg-slate-100 p-3">

                                    <div className="mb-2
                                        flex items-center
                                        gap-1 text-xs
                                        font-semibold
                                        text-green-700">

                                        <Sparkles size={13}/>

                                        Match Assistant
                                    </div>

                                    <p className="text-sm
                                        text-slate-700
                                        whitespace-pre-wrap
                                        wrap-break-word">

                                        {item.answer}
                                    </p>

                                    {isUnsupportedAnswer(
                                        item.answer
                                    ) && (
                                        <p className="mt-2
                                            text-xs
                                            text-slate-500">

                                            Try asking about
                                            scores, wickets
                                            or run rates.
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}

                        {loading && (
                            <div className="space-y-2">

                                <p className="ml-6
                                    rounded-lg
                                    bg-green-700 px-3
                                    py-2 text-sm
                                    text-white
                                    wrap-break-word">

                                    {pendingQuestion}
                                </p>

                                <div
                                    role="status"
                                    className="flex
                                        items-center gap-2
                                        rounded-lg
                                        bg-slate-100 p-3
                                        text-xs
                                        text-slate-600"
                                >
                                    <LoaderCircle
                                        size={16}
                                        className="animate-spin
                                            motion-reduce:animate-none"
                                    />

                                    Analyzing match data...
                                </div>
                            </div>
                        )}
                    </div>
                )
            }

            {error && (
                <div
                    role="alert"
                    className="mt-3 rounded-md
                        bg-red-50 p-3
                        text-xs text-red-700"
                >
                    {error}
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="mt-4"
            >
                <label
                    htmlFor="match-question"
                    className="sr-only"
                >
                    Match question
                </label>

                <div className="flex
                    items-end gap-2">

                    <textarea
                        id="match-question"
                        rows={2}
                        value={question}
                        maxLength={
                            MAX_QUESTION_LENGTH
                        }
                        onChange={event =>
                            setQuestion(
                                event.target.value
                            )
                        }
                        placeholder="Ask about this match..."
                        className="min-w-0 flex-1
                            resize-none rounded-md
                            border border-slate-200
                            px-3 py-2 text-sm
                            focus:border-green-600
                            outline-none"
                    />

                    <button
                        type="submit"
                        aria-label="Ask question"
                        disabled={
                            loading ||
                            !question.trim() ||
                            question.length >
                                MAX_QUESTION_LENGTH
                        }
                        className="flex h-11 w-11
                            shrink-0 items-center
                            justify-center rounded-md
                            bg-green-700 text-white
                            disabled:bg-slate-300"
                    >
                        {loading ? (
                            <LoaderCircle
                                size={18}
                                className="animate-spin"
                            />
                        ) : (
                            <Send size={18}/>
                        )}
                    </button>
                </div>

                <div className="mt-2 text-right
                    text-[10px] text-slate-500">

                    {question.length}/
                    {MAX_QUESTION_LENGTH}
                </div>
            </form>

            <div className="mt-3 flex
                items-start gap-2
                border-t border-slate-100
                pt-3 text-[10px]
                text-slate-500">

                <Info
                    size={13}
                    className="shrink-0"
                />

                <span>
                    Answers are based on available
                    match data. Statistics may change
                    as the match progresses.
                </span>
            </div>
        </section>
    );
};

export default AskPanel;