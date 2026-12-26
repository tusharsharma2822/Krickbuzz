import {
    formatOvers
} from "../../../utils/cricket.js";

const TeamScore = ({
    team,
    innings,
    active = false
}) => {
    return (
        <div className={`flex items-center
            justify-between gap-3 py-3
            ${active
                ? "font-bold text-slate-900"
                : "text-slate-600"
            }`}>

            <div className="flex min-w-0
                items-center gap-3">

                <div className="flex h-10 w-10
                    shrink-0 items-center
                    justify-center rounded-full
                    bg-slate-100 text-xs
                    font-bold text-slate-700">

                    {team.shortName}
                </div>

                <span className="truncate">
                    {team.name}
                </span>

                {active && (
                    <span
                        aria-label="Batting"
                        className="h-2 w-2 shrink-0
                            rounded-full bg-green-600"
                    />
                )}
            </div>

            <div className="shrink-0 text-right">
                {innings ? (
                    <>
                        <span className="text-xl
                            font-bold tabular-nums
                            sm:text-2xl">

                            {innings.runs}/{innings.wickets}
                        </span>

                        <span className="ml-2 text-sm
                            font-normal text-slate-500">

                            ({formatOvers(
                                innings.legalBalls
                            )})
                        </span>
                    </>
                ) : (
                    <span className="text-sm">
                        Yet to bat
                    </span>
                )}
            </div>
        </div>
    );
};

export default TeamScore;