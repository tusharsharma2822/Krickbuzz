import {
    Sparkles,
    Clock3
} from "lucide-react";

import {
    getBallLabel,
    getBallClass
} from "../../../utils/cricket.js";

import {
    getCommentary,
    getCommentaryStatus
} from "../../../utils/commentary.js";

const BallItem = ({ ball }) => {
    if (!ball) return null;

    const commentary =
        getCommentary(ball);

    const status =
        getCommentaryStatus(ball);

    return (
        <article className="flex min-w-0
            gap-3 border-b
            border-slate-100 py-4
            last:border-b-0">

            <div className="w-12 shrink-0
                text-center">

                <p className="mb-2 text-xs
                    font-semibold
                    text-slate-500">

                    {ball.over}.{ball.ball}
                </p>

                <div
                    className={`mx-auto flex
                        h-9 w-9 items-center
                        justify-center
                        rounded-full
                        text-sm font-bold
                        ${getBallClass(ball)}`}
                >
                    {getBallLabel(ball)}
                </div>
            </div>

            <div className="min-w-0 flex-1">

                <p className="text-sm
                    font-semibold
                    text-slate-900">

                    {ball.bowler} to {ball.batter}
                </p>

                <p className="mt-1 text-sm
                    leading-relaxed
                    text-slate-700
                    wrap-break-word">

                    {commentary}
                </p>

                <div className="mt-2 flex
                    flex-wrap items-center
                    gap-3">

                    <span className="text-xs
                        font-semibold
                        text-slate-500">

                        {ball.totalRuns}/
                        {ball.totalWickets}
                    </span>

                    {status === "ai" && (
                        <span className="flex
                            items-center gap-1
                            text-[10px]
                            text-green-700">

                            <Sparkles size={12}/>

                            AI commentary
                        </span>
                    )}

                    {status === "pending" && (
                        <span className="flex
                            items-center gap-1
                            text-[10px]
                            text-slate-500">

                            <Clock3 size={12}/>

                            Commentary pending
                        </span>
                    )}
                </div>
            </div>
        </article>
    );
};

export default BallItem;