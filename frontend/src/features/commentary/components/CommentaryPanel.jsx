import Section from "../../../components/common/Section.jsx";
import EmptyState from "../../../components/common/EmptyState.jsx";

const CommentaryPanel = () => {
    return (
        <Section title="Ball-by-ball commentary">
            <EmptyState
                title="Commentary feed"
                description="Ball-by-ball updates will appear here once the match feed is connected."
            />
        </Section>
    );
};

export default CommentaryPanel;