import * as matchLock from "../utils/matchLock.js";
import * as predictionWorker from "./prediction.worker.js";

let timer = null;
let currentTask = null;
let running = false;

export const startPredictionRecovery = (
    matchId = "demo"
) => {

    if (running) {
        return;
    }

    running = true;

    const tick = async () => {

        if (!running) {
            return;
        }

        try {

            currentTask = matchLock.withMatchLock(

                matchId,

                () => predictionWorker.recoverPredictions(
                    matchId
                )
            );

            await currentTask;

        } catch (error) {

            if (error.statusCode !== 409) {

                console.error(
                    "Prediction recovery failed:",
                    error.message
                );
            }

        } finally {

            currentTask = null;

            if (running) {

                timer = setTimeout(tick, 15000);
            }
        }
    };

    timer = setTimeout(tick, 15000);
};

export const stopPredictionRecovery = async () => {

    running = false;

    clearTimeout(timer);

    timer = null;

    if (currentTask) {

        await currentTask.catch(() => {});
    }
};