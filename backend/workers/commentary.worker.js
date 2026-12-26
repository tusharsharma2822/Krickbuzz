
import Ball from "../models/ball.model.js";

import * as aiConfig
    from "../config/ai.js";

import * as commentaryService
    from "../services/commentary.service.js";

let running = false;

let timer = null;

let currentTask = null;

export const startCommentaryWorker = (

    matchId = "demo"

) => {

    if (running) {

        return;
    }

    running = true;

    console.log("Batch commentary worker started");

    const tick = async () => {

        if (!running) {

            return;
        }

        currentTask = (async () => {

            try {

                const balls = await Ball.find({

                    matchId,

                    commentaryStatus: "pending"

                })

                    .sort({ seq: 1 })

                    .limit(

                        aiConfig.AI_CONFIG.COMMENTARY_BATCH_SIZE
                    )

                    .lean();

                if (!balls.length) {

                    return;
                }

                // One Gemini request for multiple balls

                await commentaryService
                    .processCommentaryBatch(balls);

            } catch (error) {

                console.error(

                    "Commentary worker failed:",

                    error.message
                );
            }

        })();

        try {

            await currentTask;

        } finally {

            currentTask = null;

            if (running) {

                timer = setTimeout(

                    tick,

                    aiConfig.AI_CONFIG
                        .COMMENTARY_POLL_INTERVAL_MS
                );
            }
        }
    };

    timer = setTimeout(

        tick,

        aiConfig.AI_CONFIG.COMMENTARY_POLL_INTERVAL_MS
    );
};

export const stopCommentaryWorker = async () => {

    running = false;

    clearTimeout(timer);

    if (currentTask) {

        await currentTask.catch(() => {});
    }

    console.log("Commentary worker stopped");
};
