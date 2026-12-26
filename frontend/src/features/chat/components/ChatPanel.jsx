import Section from "../../../components/common/Section.jsx";
import EmptyState from "../../../components/common/EmptyState.jsx";

const ChatPanel = () => {
    return (
        <Section title="Live fan chat">

            <EmptyState
                title="Join the conversation"
                description="Live fan chat will be available after chat integration."
            />

            <div className="flex gap-2 border-t
                border-slate-200 pt-4">

                <input
                    disabled
                    aria-label="Chat message"
                    placeholder="Write a message..."
                    className="min-w-0 flex-1
                        border border-slate-300
                        px-3 py-2 text-sm"
                />

                <button
                    disabled
                    className="bg-brand-700 px-4
                        py-2 text-sm text-white"
                >
                    Send
                </button>
            </div>
        </Section>
    );
};

export default ChatPanel;