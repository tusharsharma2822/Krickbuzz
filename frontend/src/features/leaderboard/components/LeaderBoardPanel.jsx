import Section from "../../../components/common/Section.jsx";
import EmptyState from "../../../components/common/EmptyState.jsx";

const LeaderboardPanel = () => {
    return (
        <Section title="Leaderboard">

            <div className="grid grid-cols-[40px_1fr_60px]
                border-b border-slate-200 pb-2
                text-xs font-semibold text-slate-500">

                <span>Rank</span>
                <span>Fan</span>
                <span className="text-right">
                    Points
                </span>
            </div>

            <EmptyState
                title="Fan rankings"
                description="Live rankings will appear after leaderboard integration."
            />
        </Section>
    );
};

export default LeaderboardPanel;