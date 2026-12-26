import {
    getCurrentInnings,
    getChaseInformation,
    calculateRunRate
} from "../../../utils/cricket.js";

import TeamScore from "./TeamScore.jsx";
import CurrentOver from "./CurrentOver.jsx";

const Scoreboard = ({
    match,
    balls = []
}) => {
    if (!match) return null;

    const innings = getCurrentInnings(match);

    const chase = getChaseInformation(match);

    const findTeamInnings = (team) => {
        return match.innings?.find(
            item =>
                item.battingTeam === team.shortName ||
                item.battingTeam === team.name
        );
    };

    const teamAInnings = findTeamInnings(
        match.teamA
    );

    const teamBInnings = findTeamInnings(
        match.teamB
    );

    const battingTeam = [
        match.teamA,
        match.teamB
    ].find(team =>
        team.shortName === innings?.battingTeam ||
        team.name === innings?.battingTeam
    );

    const currentRunRate = innings
        ? calculateRunRate(
            innings.runs,
            innings.legalBalls
        )
        : 0;

    return (
        <section className="border
            border-slate-200 bg-white p-4 sm:p-6">

            <div className="mb-4 flex items-start
                justify-between gap-3">

                <div>
                    <h2 className="text-lg
                        font-bold text-slate-900">

                        {match.title}
                    </h2>

                    <p className="mt-1 text-xs
                        text-slate-500">

                        {match.format} · {match.venue}
                    </p>
                </div>

                <span className={`shrink-0 text-xs
                    font-bold uppercase
                    ${match.status === "live"
                        ? "text-red-600"
                        : "text-slate-500"
                    }`}>

                    {match.status === "live"
                        ? "● LIVE"
                        : match.status}
                </span>
            </div>

            <div className="border-y
                border-slate-200 py-2">

                <TeamScore
                    team={match.teamA}
                    innings={teamAInnings}
                    active={
                        match.status === "live" &&
                        teamAInnings?.number ===
                        match.currentInnings
                    }
                />

                <TeamScore
                    team={match.teamB}
                    innings={teamBInnings}
                    active={
                        match.status === "live" &&
                        teamBInnings?.number ===
                        match.currentInnings
                    }
                />
            </div>

            {match.status === "completed" ? (
                <p className="mt-4 bg-green-50
                    p-3 text-sm font-semibold
                    text-green-800">

                    {typeof match.result === "string"
                        ? match.result
                        : "Match completed"}
                </p>
            ) : chase && (
                <p className="mt-4 bg-green-50
                    p-3 text-sm font-semibold
                    text-green-800">

                    {battingTeam?.name || "Batting team"}
                    {" need "}
                    {chase.runsRequired}
                    {" runs in "}
                    {chase.ballsRemaining}
                    {" balls"}
                </p>
            )}

            <div className="my-5 grid
                grid-cols-3 gap-3">

                <div>
                    <p className="text-xs
                        text-slate-500">
                        CRR
                    </p>

                    <p className="text-xl font-bold
                        tabular-nums">
                        {currentRunRate.toFixed(2)}
                    </p>
                </div>

                <div>
                    <p className="text-xs
                        text-slate-500">
                        RRR
                    </p>

                    <p className="text-xl font-bold
                        tabular-nums">

                        {chase?.requiredRunRate
                            ?.toFixed(2) ?? "—"}
                    </p>
                </div>

                <div>
                    <p className="text-xs
                        text-slate-500">
                        TARGET
                    </p>

                    <p className="text-xl font-bold
                        tabular-nums">

                        {match.target ?? "—"}
                    </p>
                </div>
            </div>

            {match.status === "live" && (
                <CurrentOver
                    match={match}
                    balls={balls}
                />
            )}
        </section>
    );
};

export default Scoreboard;