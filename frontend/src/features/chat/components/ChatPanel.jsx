import {
    useEffect,
    useRef
} from "react";

import {
    MessageCircle,
    RefreshCw,
    LoaderCircle
} from "lucide-react";

import { Link } from "react-router-dom";

import { env } from "../../../config/env.js";

import useAuth from "../../../hooks/useAuth.js";
import useChat from "../../../hooks/useChat.js";

import ChatMessage from "./ChatMessage.jsx";
import ChatInput from "./ChatInput.jsx";

const ChatPanel = ({
    matchId = env.DEMO_MATCH_ID,
    subscribe,
    connectionStatus
}) => {
    const { user } = useAuth();

    const {
        messages,
        loading,
        historyError,
        sending,
        sendError,
        canSend,
        cooldown,
        send,
        refresh
    } = useChat({
        matchId,
        user,
        subscribe,
        connectionStatus
    });

    const containerRef = useRef(null);
    const followLatestRef = useRef(true);

    const handleScroll = () => {
        const element = containerRef.current;

        if (!element) return;

        const remaining =
            element.scrollHeight -
            element.scrollTop -
            element.clientHeight;

        followLatestRef.current =
            remaining < 80;
    };

    useEffect(() => {
        const element = containerRef.current;

        if (
            element &&
            followLatestRef.current
        ) {
            element.scrollTop =
                element.scrollHeight;
        }
    }, [messages]);

    return (
        <section className="min-w-0
            border border-slate-200
            bg-white p-4">

            <div className="flex
                items-center justify-between">

                <div className="flex
                    items-center gap-2">

                    <MessageCircle
                        size={19}
                        className="text-green-700"
                    />

                    <h2 className="text-base
                        font-bold text-slate-900">

                        Fan Chat
                    </h2>
                </div>

                <button
                    type="button"
                    aria-label="Refresh chat"
                    disabled={loading}
                    onClick={() => void refresh()}
                    className="p-2
                        text-slate-500
                        hover:text-green-700"
                >
                    <RefreshCw
                        size={15}
                        className={
                            loading
                                ? "animate-spin"
                                : ""
                        }
                    />
                </button>
            </div>

            <p className="mt-1 text-xs
                text-slate-500">

                Join the match conversation.
            </p>

            {connectionStatus ===
                "reconnecting" && (
                    <p className="mt-2
                        text-xs text-amber-700">

                        Reconnecting live chat...
                    </p>
                )
            }

            {historyError && (
                <div
                    role="alert"
                    className="mt-3 bg-red-50
                        p-3 text-xs text-red-700"
                >
                    {historyError}

                    <button
                        type="button"
                        onClick={() => void refresh()}
                        className="ml-2 underline"
                    >
                        Retry
                    </button>
                </div>
            )}

            <div
                ref={containerRef}
                role="log"
                aria-label="Chat messages"
                aria-live="polite"
                aria-relevant="additions"
                onScroll={handleScroll}
                className="my-4 h-72
                    space-y-4 overflow-y-auto
                    overscroll-contain pr-1"
            >
                {loading &&
                    messages.length === 0 && (
                        <div
                            role="status"
                            className="flex
                                items-center
                                justify-center
                                gap-2 py-10
                                text-sm text-slate-500"
                        >
                            <LoaderCircle
                                size={16}
                                className="animate-spin"
                            />

                            Loading chat...
                        </div>
                    )
                }

                {!loading &&
                    !historyError &&
                    messages.length === 0 && (
                        <div className="py-12
                            text-center">

                            <MessageCircle
                                size={30}
                                className="mx-auto
                                    text-slate-300"
                            />

                            <p className="mt-3
                                text-sm
                                text-slate-600">

                                No messages yet.
                            </p>

                            <p className="mt-1
                                text-xs
                                text-slate-500">

                                Start the conversation!
                            </p>
                        </div>
                    )
                }

                {messages.map(message => (
                    <ChatMessage
                        key={message.id}
                        message={message}
                        currentUserId={user?.id}
                    />
                ))}
            </div>

            {sendError && (
                <div
                    role="alert"
                    className="mb-3 rounded-md
                        bg-red-50 p-3
                        text-xs text-red-700"
                >
                    {sendError}
                </div>
            )}

            {!user ? (
                <Link
                    to="/login"
                    className="block rounded-md
                        bg-green-700 px-4 py-3
                        text-center text-sm
                        font-semibold text-white"
                >
                    Sign in to chat
                </Link>
            ) : !canSend ? (
                <p className="text-sm
                    text-slate-500">

                    Chat is available for
                    fan accounts only.
                </p>
            ) : (
                <ChatInput
                    key={`${matchId}:${user.id}`}
                    onSend={send}
                    sending={sending}
                    cooldown={cooldown}
                />
            )}
        </section>
    );
};

export default ChatPanel;