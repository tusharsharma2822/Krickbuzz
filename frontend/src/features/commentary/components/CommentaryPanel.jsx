import { useState } from "react";

import BallItem from "./BallItem.jsx";

const PAGE_SIZE = 20;

const CommentaryPanel = ({
    balls = [],
    match
}) => {
    const [limit, setLimit] = useState(PAGE_SIZE);

    const [inningsFilter, setInningsFilter] =
        useState("all");

    const filteredBalls = balls
        .filter(ball =>
            !match || ball.cycle === match.cycle
        )
        .filter(ball =>
            inningsFilter === "all" ||
            ball.innings === Number(inningsFilter)
        )
        .sort((a, b) => b.seq - a.seq);

    const visibleBalls = filteredBalls.slice(
        0,
        limit
    );

    const handleFilter = (event) => {
        setInningsFilter(event.target.value);
        setLimit(PAGE_SIZE);
    };

    return (
        <section className="border
            border-slate-200 bg-white">

            <div className="flex flex-wrap
                items-center justify-between
                gap-3 border-b border-slate-200
                p-4">

                <h2 className="font-bold
                    text-slate-900">

                    Ball-by-ball Commentary
                </h2>

                <select
                    aria-label="Filter commentary by innings"
                    value={inningsFilter}
                    onChange={handleFilter}
                    className="border
                        border-slate-200
                        bg-white px-2 py-2
                        text-xs text-slate-700"
                >
                    <option value="all">
                        All innings
                    </option>

                    <option value="1">
                        1st innings
                    </option>

                    <option value="2">
                        2nd innings
                    </option>
                </select>
            </div>

            {visibleBalls.length === 0 ? (
                <p className="p-6 text-center
                    text-sm text-slate-500">

                    No deliveries available yet.
                </p>
            ) : (
                visibleBalls.map(ball => (
                    <BallItem
                        key={ball.seq}
                        ball={ball}
                    />
                ))
            )}

            {filteredBalls.length > limit && (
                <div className="border-t
                    border-slate-200 p-4
                    text-center">

                    <button
                        type="button"
                        onClick={() =>
                            setLimit(previous =>
                                previous + PAGE_SIZE
                            )
                        }
                        className="text-sm
                            font-semibold
                            text-brand-700
                            hover:underline"
                    >
                        Load more commentary
                    </button>
                </div>
            )}
        </section>
    );
};

export default CommentaryPanel;