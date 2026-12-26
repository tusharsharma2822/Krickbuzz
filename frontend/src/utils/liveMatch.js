import {
    formatOvers,
    calculateRunRate
} from "./cricket.js";

export const isValidSequence = (seq) => {
    return Number.isSafeInteger(seq) && seq > 0;
};

export const classifySequence = (
    lastSeq,
    incomingSeq
) => {
    if (!isValidSequence(incomingSeq)) {
        return "invalid";
    }

    if (incomingSeq <= lastSeq) {
        return "duplicate";
    }

    if (incomingSeq !== lastSeq + 1) {
        return "gap";
    }

    return "next";
};

export const requiresSnapshot = (
    match,
    ball
) => {
    if (!match) return true;

    if (ball.cycle !== match.cycle) {
        return true;
    }

    if (
        ball.innings !== match.currentInnings
    ) {
        return true;
    }

    if (
        ball.inningsCompleted ||
        ball.matchCompleted
    ) {
        return true;
    }

    if (
        !Number.isSafeInteger(ball.totalRuns) ||
        !Number.isSafeInteger(ball.totalWickets) ||
        !Number.isSafeInteger(ball.legalBalls)
    ) {
        return true;
    }

    return !match.innings?.some(
        innings => innings.number === ball.innings
    );
};

export const applyBallToMatch = (
    match,
    ball
) => {
    if (
        !match ||
        ball.seq <= match.lastSeq
    ) {
        return match;
    }

    if (requiresSnapshot(match, ball)) {
        return match;
    }

    const innings = match.innings.map(item => {
        if (item.number !== ball.innings) {
            return item;
        }

        return {
            ...item,
            runs: ball.totalRuns,
            wickets: ball.totalWickets,
            legalBalls: ball.legalBalls,
            overs: formatOvers(ball.legalBalls),
            runRate: calculateRunRate(
                ball.totalRuns,
                ball.legalBalls
            )
        };
    });

    return {
        ...match,
        innings,
        lastSeq: ball.seq
    };
};

export const applyCommentaryEvent = (
    balls,
    event
) => {
    return balls.map(ball => {
        if (ball.seq !== event.seq) {
            return ball;
        }

        return {
            ...ball,
            commentary: event.commentary,
            commentaryStatus: "completed",
            commentarySource: event.source
        };
    });
};

export const retainRecentCycles = (
    balls,
    cycle
) => {
    return balls.filter(ball =>
        ball.cycle == null ||
        ball.cycle >= cycle - 1
    );
};