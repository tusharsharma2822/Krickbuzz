import { z } from "zod";
import Ball from "../models/ball.model.js";
import * as aiService from "./ai.service.js";
import * as realtimeService from "./realtime.service.js";

const selectionSchema = z.object({

    choice: z.number().int().min(0).max(2)

}).strict();

export const buildCommentaryOptions = (ball) => {

    const batter = ball.batter;
    const bowler = ball.bowler;

    const total =
        ball.runs + (ball.extraRuns ?? 0);

    const score =
        `${ball.totalRuns}/${ball.totalWickets}`;

    if (ball.isWicket) {

        return [

            `WICKET! ${batter} is dismissed. Score: ${score}.`,

            `A breakthrough for the bowling side! ${batter} is out.`,

            `${bowler} delivers a wicket ball. The score is ${score}.`
        ];
    }

    if (ball.extraType === "wide") {

        return [

            `Wide ball from ${bowler}. ${total} extra run(s).`,

            `The batting side gets ${total} run(s) from a wide delivery.`,

            `Wide called! Score moves to ${score}.`
        ];
    }

    if (ball.extraType === "no-ball") {

        return [

            `No-ball from ${bowler}! ${total} total run(s) added.`,

            `An illegal delivery. The batting side gains ${total} run(s).`,

            `No-ball called. Score: ${score}.`
        ];
    }

    if (ball.runs === 6) {

        return [

            `SIX! ${batter} adds six runs. Score: ${score}.`,

            `Six runs for ${batter}! A big delivery for the batting side.`,

            `${batter} scores six off ${bowler}.`
        ];
    }

    if (ball.runs === 4) {

        return [

            `FOUR! ${batter} adds four runs.`,

            `Four runs off ${bowler}'s delivery. Score: ${score}.`,

            `${batter} collects four runs for the batting side.`
        ];
    }

    if (total === 0) {

        return [

            `Dot ball! ${bowler} keeps ${batter} scoreless.`,

            `No run from that delivery. Score remains ${score}.`,

            `${batter} cannot add to the score.`
        ];
    }

    return [

        `${batter} scores ${total} run(s).`,

        `${total} run(s) added to the total. Score: ${score}.`,

        `${bowler} concedes ${total} run(s) on that delivery.`
    ];
};

export const generateCommentary = async (ball) => {

    const options = buildCommentaryOptions(ball);

    const prompt = `
You are a live cricket commentator.

Choose the most engaging commentary option
for the verified delivery below.

Do not invent any additional facts.

Delivery:
${JSON.stringify({

    innings: ball.innings,
    over: ball.over,
    ball: ball.ball,
    batter: ball.batter,
    bowler: ball.bowler,
    runs: ball.runs,
    extraRuns: ball.extraRuns,
    isWicket: ball.isWicket,
    totalRuns: ball.totalRuns,
    totalWickets: ball.totalWickets

})}

Available commentary options:
${JSON.stringify(options)}

Return only JSON:
{"choice": 0}

Choice must be 0, 1 or 2.
`;

    try {

        const result = selectionSchema.parse(

            await aiService.generateJSON(prompt)
        );

        return {

            commentary: options[result.choice],

            source: "ai"
        };

    } catch (error) {

        console.error(

            "Commentary AI fallback:",

            error.message
        );

        return {

            commentary: options[0],

            source: "fallback"
        };
    }
};

export const processCommentary = async (ball) => {

    const result = await generateCommentary(ball);

    const updatedBall = await Ball.findOneAndUpdate(

        {

            _id: ball._id,

            commentaryStatus: "pending"
        },

        {

            $set: {

                commentary: result.commentary,

                commentarySource: result.source,

                commentaryStatus: "completed"
            }
        },

        {

            returnDocument: "after"
        }
    );

    if (!updatedBall) {

        return null;
    }

    await realtimeService.publishEvent(

        updatedBall.matchId,

        {

            type: "commentary",

            matchId: updatedBall.matchId,

            seq: updatedBall.seq,

            innings: updatedBall.innings,

            over: updatedBall.over,

            ball: updatedBall.ball,

            commentary: updatedBall.commentary,

            source: updatedBall.commentarySource
        }
    );

    return updatedBall;
};


export const processCommentaryBatch = async (balls) => {

    if (!balls.length) {

        return;
    }

    const deliveries = balls.map(ball => ({

        seq: ball.seq,

        options: buildCommentaryOptions(ball)

    }));

    const batchSchema = z.object({

        selections: z.array(

            z.object({

                seq: z.number().int(),

                choice: z.number().int().min(0).max(2)

            }).strict()
        )

    }).strict();

    const prompt = `
You are a live cricket commentator.

For every delivery, choose the most engaging
commentary option from the provided options.

Do not invent any facts.
Return one selection for every delivery.

Deliveries:
${JSON.stringify(deliveries)}

Return only valid JSON in this format:

{
    "selections": [
        {
            "seq": 123,
            "choice": 0
        }
    ]
}

Use the actual sequence numbers provided.
Choice must be 0, 1 or 2.
`;

    let selections = new Map();

    try {

        const result = batchSchema.parse(

            await aiService.generateJSON(prompt)
        );

        selections = new Map(

            result.selections.map(item => [

                item.seq,

                item.choice
            ])
        );

        console.log(

            `[AI COMMENTARY] Batch processed: ${balls.length} balls`
        );

    } catch (error) {

        console.error(

            "[AI COMMENTARY] Batch fallback:",

            error.message
        );
    }

    for (const ball of balls) {

        const options = buildCommentaryOptions(ball);

        const choice = selections.get(ball.seq);

        const isAI = choice !== undefined;

        const commentary = options[choice ?? 0];

        const source = isAI ? "ai" : "fallback";

        const updatedBall = await Ball.findOneAndUpdate(

            {

                _id: ball._id,

                commentaryStatus: "pending"
            },

            {

                $set: {

                    commentary,

                    commentarySource: source,

                    commentaryStatus: "completed"
                }
            },

            {

                returnDocument: "after"
            }
        );

        if (!updatedBall) {

            continue;
        }

        await realtimeService.publishEvent(

            updatedBall.matchId,

            {

                type: "commentary",

                matchId: updatedBall.matchId,

                seq: updatedBall.seq,

                innings: updatedBall.innings,

                over: updatedBall.over,

                ball: updatedBall.ball,

                commentary,

                source
            }
        );
    }
};
