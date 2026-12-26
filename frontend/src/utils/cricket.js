export const formatOvers = (legalBalls = 0) => {
    return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
};

export const calculateRunRate = (
    runs = 0,
    legalBalls = 0
) => {
    if (legalBalls === 0) return 0;

    return Number(
        ((runs * 6) / legalBalls).toFixed(2)
    );
};

export const getCurrentInnings = (match) => {
    return match?.innings?.find(
        innings =>
            innings.number === match.currentInnings
    ) || null;
};

export const getChaseInformation = (match) => {
    const innings = getCurrentInnings(match);

    if (
        !innings ||
        match.currentInnings !== 2 ||
        match.target == null
    ) {
        return null;
    }

    const runsRequired = Math.max(
        0,
        match.target - innings.runs
    );

    const ballsRemaining = Math.max(
        0,
        match.totalOvers * 6 - innings.legalBalls
    );

    const requiredRunRate =
        ballsRemaining > 0
            ? Number(
                (
                    runsRequired * 6 /
                    ballsRemaining
                ).toFixed(2)
            )
            : null;

    return {
        runsRequired,
        ballsRemaining,
        requiredRunRate
    };
};

export const getBallLabel = (ball) => {
    if (ball.extraType === "wide") {
        return "Wd";
    }

    if (ball.extraType === "no-ball") {
        return "Nb";
    }

    if (ball.isWicket) {
        return "W";
    }

    return String(ball.runs ?? 0);
};

export const getBallClass = (ball) => {
    if (ball.isWicket) {
        return "bg-red-600 text-white";
    }

    if (ball.extraType !== "none" && ball.extraType) {
        return "bg-amber-100 text-amber-800";
    }

    if (ball.runs === 6) {
        return "bg-brand-700 text-white";
    }

    if (ball.runs === 4) {
        return "bg-blue-600 text-white";
    }

    return "bg-slate-100 text-slate-700";
};

export const mergeBalls = (
    existing = [],
    incoming = []
) => {
    const map = new Map();

    for (const ball of [...existing, ...incoming]) {
        if (!Number.isSafeInteger(ball.seq)) {
            continue;
        }

        map.set(ball.seq, {
            ...map.get(ball.seq),
            ...ball
        });
    }

    return [...map.values()].sort(
        (a, b) => a.seq - b.seq
    );
};

export const getCurrentOverBalls = (
    match,
    balls = []
) => {
    const innings = getCurrentInnings(match);

    if (!innings) return [];

    const currentOver = Math.min(
        Math.floor(innings.legalBalls / 6),
        match.totalOvers - 1
    );

    return balls.filter(ball =>
        ball.cycle === match.cycle &&
        ball.innings === match.currentInnings &&
        ball.over === currentOver
    );
};

export const getLatestSequence = (balls = []) => {
    return balls.reduce(
        (latest, ball) =>
            Math.max(latest, ball.seq || 0),
        0
    );
};