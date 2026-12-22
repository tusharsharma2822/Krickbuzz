import Match from "../models/match.model.js";

export const initializeDemoMatch = async () => {

    const match = await Match.findOneAndUpdate(

        {
            matchId: "demo"
        },

        {
            $setOnInsert: {

                matchId: "demo",

                title: "India vs Australia",

                teamA: {
                    name: "India",
                    shortName: "IND"
                },

                teamB: {
                    name: "Australia",
                    shortName: "AUS"
                },

                venue: "Demo Cricket Stadium",

                format: "T20",

                status: "live",

                totalOvers: 20,

                currentInnings: 1,

                innings: [

                    {
                        number: 1,
                        battingTeam: "IND",
                        bowlingTeam: "AUS",
                        runs: 0,
                        wickets: 0,
                        legalBalls: 0,
                        extras: 0,
                        completed: false
                    },

                    {
                        number: 2,
                        battingTeam: "AUS",
                        bowlingTeam: "IND",
                        runs: 0,
                        wickets: 0,
                        legalBalls: 0,
                        extras: 0,
                        completed: false
                    }

                ],

                target: null,

                lastSeq: 0,

                cycle: 1,

                isDemo: true,

                result: null
            }
        },

        {
            upsert: true,
            returnDocument: "after",
            setDefaultsOnInsert: true,
            runValidators: true
        }

    );

    console.log(
        `Demo match initialized: ${match.matchId}`
    );

    return match;
};