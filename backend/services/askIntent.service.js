const INTENT_PATTERNS = [
    {
        intent: "SCORE",
        patterns: [
            /^(what is|what's) (the )?(current |live )?score$/,
            /^(current |live )?score$/,
            /^how many overs (have been|are) bowled$/,
            /^what is the current innings score$/,
            /^what is the score now$/
        ]
    },
    {
        intent: "RUN_RATE",
        patterns: [
            /^(what is|what's) (the )?(current )?run rate$/,
            /^(current )?run rate$/,
            /^crr$/
        ]
    },
    {
        intent: "WICKETS",
        patterns: [
            /^how many wickets have fallen$/,
            /^how many wickets have been lost$/,
            /^how many wickets$/,
            /^wickets$/,
            /^wickets lost$/,
            /^what is the current wicket count$/
        ]
    },
    {
        intent: "CHASE",
        patterns: [
            /^how many runs are needed to win$/,
            /^how many runs (are )?required$/,
            /^how many runs (are )?needed$/,
            /^(what is|what's) (the )?target$/,
            /^(what is|what's) (the )?required run rate$/,
            /^required run rate$/,
            /^rrr$/,
            /^target$/,
            /^how many balls (are )?(left|remaining)$/,
            /^what is the chase situation$/
        ]
    },
    {
        intent: "TOP_SCORER",
        patterns: [
            /^who is the top scorer$/,
            /^who is the leading run scorer$/,
            /^who has scored the most runs$/,
            /^top scorer$/
        ]
    },
    {
        intent: "LAST_BALL",
        patterns: [
            /^what happened (on|in) the last (ball|delivery)$/,
            /^last ball$/,
            /^last delivery$/
        ]
    },
    {
        intent: "RECENT_BALLS",
        patterns: [
            /^last six balls$/,
            /^last 6 balls$/,
            /^what happened in the last six balls$/,
            /^show (me )?the last six balls$/
        ]
    },
    {
        intent: "MATCH_RESULT",
        patterns: [
            /^who won$/,
            /^who won the match$/,
            /^what is the match result$/,
            /^match result$/
        ]
    },
    {
        intent: "EXTRAS",
        patterns: [
            /^how many extras$/,
            /^how many extras have been conceded$/,
            /^total extras$/,
            /^extras$/
        ]
    }
];

export const normalizeQuestion = (question) => {
    if (typeof question !== "string") {
        return "";
    }

    return question
        .toLowerCase()
        .trim()
        .replace(/[?!.,]+$/g, "")
        .replace(/\s+/g, " ");
};

export const detectLocalIntent = (
    question,
    stats = {}
) => {
    const normalized =
        normalizeQuestion(question);

    if (!normalized) {
        return null;
    }

    for (const rule of INTENT_PATTERNS) {
        if (
            rule.patterns.some(
                pattern => pattern.test(normalized)
            )
        ) {
            return {
                intent: rule.intent,
                player: null
            };
        }
    }

    const playerMatch = normalized.match(
        /^how many runs has (.+) scored$/
    );

    if (playerMatch) {
        const requestedName =
            playerMatch[1].trim();

        const players =
            (stats.battingStats || []).filter(
                player => {
                    const name =
                        player._id.toLowerCase();

                    return (
                        name === requestedName ||
                        name.split(/\s+/)
                            .includes(requestedName)
                    );
                }
            );

        if (players.length === 1) {
            return {
                intent: "PLAYER_RUNS",
                player: players[0]._id
            };
        }
    }

    return null;
};