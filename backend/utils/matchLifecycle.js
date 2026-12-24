export const createInnings = (
    number,
    battingTeam,
    bowlingTeam
) => ({

    number,

    battingTeam,

    bowlingTeam,

    runs: 0,

    wickets: 0,

    legalBalls: 0,

    extras: 0,

    completed: false,

    strikerIndex: 0,

    nonStrikerIndex: 1,

    nextBatterIndex: 2,

    freeHit: false
});

export const rotateStrike = (innings) => {

    const striker = innings.strikerIndex;

    innings.strikerIndex =
        innings.nonStrikerIndex;

    innings.nonStrikerIndex = striker;
};

export const calculateResult = (match) => {

    const first = match.innings[0];

    const second = match.innings[1];

    if (second.runs > first.runs) {

        return `${second.battingTeam} won by ${
            10 - second.wickets
        } wickets`;
    }

    if (first.runs > second.runs) {

        return `${first.battingTeam} won by ${
            first.runs - second.runs
        } runs`;
    }

    return "Match tied";
};

export const resetDemoMatch = (match) => {

    match.cycle += 1;

    match.currentInnings = 1;

    match.target = null;

    match.result = null;

    match.status = "live";

    match.innings = [

        createInnings(
            1,
            match.teamA.shortName,
            match.teamB.shortName
        ),

        createInnings(
            2,
            match.teamB.shortName,
            match.teamA.shortName
        )
    ];

    return match;
};