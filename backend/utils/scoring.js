export const formatOvers = (legalBalls) => {

    const overs = Math.floor(legalBalls / 6);

    const balls = legalBalls % 6;

    return `${overs}.${balls}`;
};

export const calculateRunRate = (runs, legalBalls) => {

    if (legalBalls === 0) {
        return 0;
    }

    return Number(
        ((runs * 6) / legalBalls).toFixed(2)
    );
};

export const calculateRequiredRunRate = (
    target,
    runs,
    legalBalls,
    totalOvers
) => {

    const remainingRuns = Math.max(
        target - runs,
        0
    );

    const remainingBalls = Math.max(
        totalOvers * 6 - legalBalls,
        0
    );

    if (remainingRuns === 0) {
        return 0;
    }

    if (remainingBalls === 0) {
        return null;
    }

    return Number(
        (
            remainingRuns * 6 / remainingBalls
        ).toFixed(2)
    );
};

export const applyDelivery = (
    innings,
    delivery
) => {

    if (innings.completed) {
        throw new Error("Innings already completed");
    }

    const runs = delivery.runs ?? 0;

    const extraRuns = delivery.extraRuns ?? 0;

    const extraType = delivery.extraType ?? "none";

    const isWicket = delivery.isWicket ?? false;

    if (
        !Number.isInteger(runs) ||
        !Number.isInteger(extraRuns) ||
        runs < 0 ||
        extraRuns < 0
    ) {
        throw new Error("Invalid delivery runs");
    }

    if (
        !["none", "wide", "no-ball"].includes(extraType)
    ) {
        throw new Error("Invalid extra type");
    }

    if (extraType === "none" && extraRuns !== 0) {
        throw new Error("Invalid extras");
    }

    if (extraType !== "none" && extraRuns < 1) {
        throw new Error("Extra run is required");
    }

    if (extraType === "wide" && runs !== 0) {
        throw new Error("Wide cannot have bat runs");
    }

    const isLegal = extraType === "none";

    if (isWicket && !isLegal) {
        throw new Error(
            "Wicket on illegal delivery is unsupported"
        );
    }

    const updatedInnings = {

        ...innings,

        runs: innings.runs + runs + extraRuns,

        wickets: innings.wickets + (
            isWicket ? 1 : 0
        ),

        legalBalls: innings.legalBalls + (
            isLegal ? 1 : 0
        ),

        extras: innings.extras + extraRuns
    };

    return {

        innings: updatedInnings,

        isLegal,

        over: Math.floor(
            innings.legalBalls / 6
        ),

        ball: innings.legalBalls % 6 + 1,

        overs: formatOvers(
            updatedInnings.legalBalls
        ),

        runRate: calculateRunRate(
            updatedInnings.runs,
            updatedInnings.legalBalls
        )
    };
};

export const isInningsComplete = (
    innings,
    totalOvers,
    target = null
) => {

    return (

        innings.wickets >= 10 ||

        innings.legalBalls >= totalOvers * 6 ||

        (
            target !== null &&
            innings.runs >= target
        )

    );
};