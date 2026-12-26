export const getFactualCommentary = (ball) => {
    if (!ball) return "";

    const batter = ball.batter || "Batter";
    const bowler = ball.bowler || "Bowler";

    const delivery =
        `${bowler} to ${batter}.`;

    const totalRuns =
        (ball.runs || 0) +
        (ball.extraRuns || 0);

    if (ball.isWicket) {
        return `${delivery} Wicket!`;
    }

    if (ball.extraType === "wide") {
        return `${delivery} Wide ball. ${totalRuns} run(s) added.`;
    }

    if (ball.extraType === "no-ball") {
        return `${delivery} No-ball. ${totalRuns} run(s) added.`;
    }

    if (ball.runs === 6) {
        return `${delivery} SIX!`;
    }

    if (ball.runs === 4) {
        return `${delivery} FOUR!`;
    }

    if (totalRuns === 0) {
        return `${delivery} Dot ball.`;
    }

    return `${delivery} ${totalRuns} ${
        totalRuns === 1 ? "run" : "runs"
    } scored.`;
};

export const getCommentary = (ball) => {
    if (
        typeof ball?.commentary === "string" &&
        ball.commentary.trim()
    ) {
        return ball.commentary.trim();
    }

    return getFactualCommentary(ball);
};

export const getCommentaryStatus = (ball) => {
    if (
        typeof ball?.commentary !== "string" ||
        !ball.commentary.trim()
    ) {
        return "pending";
    }

    const source =
        ball.commentarySource ||
        ball.source;

    return source === "ai"
        ? "ai"
        : "factual";
};