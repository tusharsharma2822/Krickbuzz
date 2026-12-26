const getOvers = (innings) => {
    if (innings.overs !== undefined) {
        return innings.overs;
    }

    const balls = innings.legalBalls || 0;

    return `${Math.floor(balls / 6)}.${balls % 6}`;
};

const Scoreboard = ({ match }) => {
    if (!match) return null;

    const inningsList = match.innings || [];

    const current = inningsList.find(
        (innings) =>
            innings.number === match.currentInnings
    );

    const isLive = match.status === "live";

    const teams = [match.teamA, match.teamB]
        .filter(Boolean);

    const getTeamInnings = (team) => {
        return inningsList.find(
            (innings) =>
                innings.battingTeam === team.shortName ||
                innings.battingTeam === team.name
        );
    };

    const runsRequired = Math.max(
        0,
        (match.target || 0) - (current?.runs || 0)
    );

    const ballsRemaining = Math.max(
        0,
        (match.totalOvers || 20) * 6 -
        (current?.legalBalls || 0)
    );

    const showChase =
        isLive &&
        match.currentInnings === 2 &&
        match.target != null;

    return (
        <section className="border border-slate-200
            bg-white">

            <div className="border-b border-slate-200
                px-4 py-4 sm:px-6">

                <div className="flex flex-wrap items-center
                    gap-2 text-xs font-semibold">

                    {isLive ? (
                        <span className="flex items-center
                            gap-2 text-red-600">

                            <span className="live-dot h-2 w-2
                                rounded-full bg-red-600" />

                            LIVE
                        </span>
                    ) : (
                        <span className="uppercase
                            text-slate-500">

                            {match.status}
                        </span>
                    )}

                    <span className="text-slate-400">
                        ·
                    </span>

                    <span className="text-slate-500">
                        {match.format}
                    </span>

                    {match.isDemo && (
                        <span className="text-slate-500">
                            · DEMO MATCH
                        </span>
                    )}
                </div>

                <h1 className="mt-2 text-xl
                    font-bold sm:text-2xl">

                    {match.title}
                </h1>

                {match.venue && (
                    <p className="mt-1 text-xs
                        text-slate-500">

                        {match.venue}
                    </p>
                )}
            </div>

            <div className="space-y-5 px-4 py-6 sm:px-6">

                {teams.map((team) => {
                    const innings = getTeamInnings(team);

                    const batting =
                        isLive &&
                        current &&
                        innings &&
                        current.number === innings.number;

                    const hasStarted =
                        innings &&
                        (
                            innings.number <=
                            match.currentInnings
                        );

                    return (
                        <div
                            key={team.shortName}
                            className="flex items-center
                                justify-between gap-3"
                        >
                            <div className="flex min-w-0
                                items-center gap-3">

                                <div className="flex h-11 w-11
                                    shrink-0 items-center
                                    justify-center
                                    bg-slate-100 text-sm
                                    font-bold text-slate-700">

                                    {team.shortName}
                                </div>

                                <div className="min-w-0">
                                    <p className="truncate
                                        font-bold">

                                        {team.name}
                                    </p>

                                    {batting && (
                                        <p className="text-xs
                                            text-brand-700">

                                            Batting
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="shrink-0
                                text-right">

                                {hasStarted ? (
                                    <>
                                        <p className={`score-number
                                            text-2xl font-bold
                                            sm:text-3xl ${
                                                batting
                                                    ? "text-slate-900"
                                                    : "text-slate-600"
                                            }`}>

                                            {innings.runs}/
                                            {innings.wickets}
                                        </p>

                                        <p className="text-xs
                                            text-slate-500">

                                            ({getOvers(innings)} ov)
                                        </p>
                                    </>
                                ) : (
                                    <p className="text-sm
                                        text-slate-400">

                                        Yet to bat
                                    </p>
                                )}
                            </div>
                        </div>
                    );
                })}

                {showChase && (
                    <p className="text-sm font-semibold
                        text-brand-700">

                        {current?.battingTeam} need{" "}
                        {runsRequired} runs in{" "}
                        {ballsRemaining} balls
                    </p>
                )}

                {match.result && (
                    <p className="text-sm font-semibold
                        text-brand-700">

                        {typeof match.result === "string"
                            ? match.result
                            : "Match completed"}
                    </p>
                )}
            </div>

            {current && (
                <div className="grid grid-cols-3
                    divide-x divide-slate-200
                    border-t border-slate-200
                    bg-slate-50 py-3 text-center">

                    <div>
                        <p className="text-xs text-slate-500">
                            CRR
                        </p>

                        <p className="mt-1 font-bold">
                            {Number(
                                current.runRate || 0
                            ).toFixed(2)}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-slate-500">
                            RRR
                        </p>

                        <p className="mt-1 font-bold">
                            {showChase && ballsRemaining > 0
                                ? (
                                    runsRequired * 6 /
                                    ballsRemaining
                                ).toFixed(2)
                                : "—"}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-slate-500">
                            Target
                        </p>

                        <p className="mt-1 font-bold">
                            {match.target ?? "—"}
                        </p>
                    </div>
                </div>
            )}
        </section>
    );
};

export default Scoreboard;