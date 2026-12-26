import {
    formatChatTime
} from "../../../utils/chat.js";

const ChatMessage = ({
    message,
    currentUserId
}) => {
    const isOwnMessage =
        Boolean(currentUserId) &&
        String(message.userId) ===
            String(currentUserId);

    const initials =
        message.name?.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word =>
                word.charAt(0).toUpperCase()
            )
            .join("") || "F";

    return (
        <article
            className={`flex min-w-0 gap-2
                ${
                    isOwnMessage
                        ? "flex-row-reverse"
                        : ""
                }`}
        >
            <div
                aria-hidden="true"
                className="flex h-8 w-8
                    shrink-0 items-center
                    justify-center rounded-full
                    bg-green-100 text-xs
                    font-bold text-green-800"
            >
                {initials}
            </div>

            <div
                className={`min-w-0 max-w-[85%]
                    ${
                        isOwnMessage
                            ? "text-right"
                            : ""
                    }`}
            >
                <div className="mb-1 flex
                    flex-wrap items-center
                    gap-2 text-[10px]
                    text-slate-500">

                    <span className="font-semibold
                        text-slate-700">

                        {isOwnMessage
                            ? "You"
                            : message.name || "Fan"}
                    </span>

                    <time dateTime={message.createdAt}>
                        {formatChatTime(
                            message.createdAt
                        )}
                    </time>
                </div>

                <p
                    className={`whitespace-pre-wrap
                        wrap-break-word
                        rounded-lg px-3 py-2
                        text-left text-sm
                        ${
                            isOwnMessage
                                ? "bg-green-100 text-green-900"
                                : "bg-slate-100 text-slate-800"
                        }`}
                >
                    {message.text}
                </p>
            </div>
        </article>
    );
};

export default ChatMessage;