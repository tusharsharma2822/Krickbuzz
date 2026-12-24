const outcomes = [

    {
        probability: 30,
        runs: 0
    },

    {
        probability: 28,
        runs: 1
    },

    {
        probability: 10,
        runs: 2
    },

    {
        probability: 2,
        runs: 3
    },

    {
        probability: 15,
        runs: 4
    },

    {
        probability: 7,
        runs: 6
    },

    {
        probability: 4,
        runs: 0,
        isWicket: true
    },

    {
        probability: 3,
        runs: 0,
        extraRuns: 1,
        extraType: "wide"
    },

    {
        probability: 1,
        runs: 0,
        extraRuns: 1,
        extraType: "no-ball"
    }
];

export const generateDelivery = () => {

    let random = Math.random() * 100;

    for (const outcome of outcomes) {

        random -= outcome.probability;

        if (random < 0) {

            return {

                runs: outcome.runs,

                extraRuns: outcome.extraRuns ?? 0,

                extraType: outcome.extraType ?? "none",

                isWicket: outcome.isWicket ?? false
            };
        }
    }

    return {
        runs: 0,
        extraRuns: 0,
        extraType: "none",
        isWicket: false
    };
};