import { useState } from "react";

import {
    Send,
    LoaderCircle,
    ShieldCheck
} from "lucide-react";

import {
    MAX_MESSAGE_LENGTH
} from "../../../utils/chat.js";

const ChatInput = ({
    onSend,
    sending = false,
    cooldown = 0
}) => {
    const [text, setText] = useState("");

    const disabled =
        sending ||
        cooldown > 0 ||
        !text.trim() ||
        text.length > MAX_MESSAGE_LENGTH;

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (disabled) return;

        const submittedText = text;

        const success = await onSend(
            submittedText
        );

        if (success) {
            setText(previous =>
                previous === submittedText
                    ? ""
                    : previous
            );
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="border-t
                border-slate-200 pt-3"
        >
            <label
                htmlFor="fan-chat-message"
                className="sr-only"
            >
                Chat message
            </label>

            <div className="flex
                items-end gap-2">

                <textarea
                    id="fan-chat-message"
                    value={text}
                    rows={2}
                    maxLength={MAX_MESSAGE_LENGTH}
                    placeholder="Share your thoughts..."
                    onChange={event =>
                        setText(event.target.value)
                    }
                    className="min-w-0 flex-1
                        resize-none rounded-md
                        border border-slate-200
                        px-3 py-2 text-sm
                        outline-none
                        focus:border-green-600"
                />

                <button
                    type="submit"
                    aria-label="Send message"
                    disabled={disabled}
                    className="flex h-11 w-11
                        shrink-0 items-center
                        justify-center rounded-md
                        bg-green-700 text-white
                        disabled:bg-slate-300"
                >
                    {sending ? (
                        <LoaderCircle
                            size={18}
                            className="animate-spin"
                        />
                    ) : (
                        <Send size={18}/>
                    )}
                </button>
            </div>

            <div className="mt-2 flex
                items-center justify-between
                gap-2 text-[10px]
                text-slate-500">

                <span className="flex
                    items-center gap-1">

                    <ShieldCheck
                        size={13}
                        className="text-green-700"
                    />

                    AI-moderated chat
                </span>

                <span>
                    {text.length}/{MAX_MESSAGE_LENGTH}
                </span>
            </div>

            {sending && (
                <p
                    role="status"
                    className="mt-2 text-xs
                        text-slate-500"
                >
                    Checking message...
                </p>
            )}

            {cooldown > 0 && (
                <p
                    role="status"
                    className="mt-2 text-xs
                        text-amber-700"
                >
                    Please wait {cooldown}s
                    before sending again.
                </p>
            )}
        </form>
    );
};

export default ChatInput;