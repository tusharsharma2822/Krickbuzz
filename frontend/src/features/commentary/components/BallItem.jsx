import {
    getBallLabel,
    getBallClass
} from "../../../utils/cricket.js";

const BallItem = ({ ball }) => {
    const fallbackText = () => {
        const runs =
            (ball.runs || 0) +
            (ball.extraRuns || 0);

        if (ball.isWicket) {
            return `Wicket. ${runs} run(s) added.`;
        }

        if (ball.extraType === "wide") {
            return `Wide. ${runs} extra run(s).`;
        }

        if (ball.extraType === "no-ball") {
            return `No-ball. ${runs} total run(s).`;
        }

        if (ball.runs === 0) {
            return "Dot ball. No run.";
        }

        if (ball.runs === 4) {
            return "FOUR!";
        }

        if (ball.runs === 6) {
            return "SIX!";
        }

        return `${ball.runs} run(s) scored.`;
    };

    return (
        <article className="flex items-start
            gap-3 border-b border-slate-100
            px-4 py-4 last:border-b-0">

            <div className="w-10 shrink-0
                pt-1 text-xs font-semibold
                text-slate-600">

                {ball.over}.{ball.ball}
            </div>

            <span className={`flex h-8 w-8
                shrink-0 items-center
                justify-center rounded-full
                text-xs font-bold
                ${getBallClass(ball)}`}>

                {getBallLabel(ball)}
            </span>

            <div className="min-w-0 flex-1">

                <p className="text-xs font-medium
                    text-slate-500">

                    {ball.bowler} to {ball.batter}
                </p>

                <p className="mt-1 break-words
                    text-sm leading-relaxed
                    text-slate-800">

                    {ball.commentary || fallbackText()}
                </p>

                <div className="mt-2 flex
                    flex-wrap items-center gap-2">

                    <span className="text-xs
                        text-slate-500">

                        {ball.totalRuns}/{ball.totalWickets}
                    </span>

                    {!ball.commentary && (
                        <span className="text-xs
                            text-slate-400">

                            Commentary pending
                        </span>
                    )}
                </div>
            </div>
        </article>
    );
};

export default BallItem;