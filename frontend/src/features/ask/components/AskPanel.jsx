import Section from "../../../components/common/Section.jsx";

const AskPanel = () => {
    return (
        <Section title="Ask the Match">

            <p className="text-sm leading-relaxed
                text-slate-600">

                Ask questions about scores, wickets,
                run rates and match statistics.
            </p>

            <div className="mt-4 flex gap-2">

                <input
                    disabled
                    aria-label="Match question"
                    placeholder="Ask about the match..."
                    className="min-w-0 flex-1
                        border border-slate-300
                        px-3 py-2 text-sm"
                />

                <button
                    disabled
                    className="bg-brand-700 px-4
                        py-2 text-sm text-white"
                >
                    Ask
                </button>
            </div>

            <p className="mt-3 text-xs text-slate-500">
                Match assistant integration pending.
            </p>
        </Section>
    );
};

export default AskPanel;