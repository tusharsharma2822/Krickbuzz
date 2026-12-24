import * as simulationService from "../services/simulation.service.js";

let timer = null;

let running = false;

let currentTask = null;

export const startSimulator = (
    matchId = "demo",
    intervalMs = 2500
) => {

    if (running) {

        console.log(
            "Simulator is already running"
        );

        return;
    }

    running = true;

    console.log(
        `Simulator started for match: ${matchId}`
    );

    const tick = async () => {

        if (!running) {
            return;
        }

        const startedAt = Date.now();

        try {

            currentTask =
                simulationService.simulateBall(
                    matchId
                );

            const ball = await currentTask;

            console.log(

                `[BALL ${ball.seq}] ` +

                `Cycle ${ball.cycle} | ` +

                `Innings ${ball.innings} | ` +

                `${ball.totalRuns}/` +

                `${ball.totalWickets} | ` +

                `Overs: ${ball.overs}`
            );

        } catch (error) {

            console.error(
                "Simulator error:",
                error.message
            );

        } finally {

            currentTask = null;

            if (running) {

                const elapsed =
                    Date.now() - startedAt;

                timer = setTimeout(

                    tick,

                    Math.max(
                        0,
                        intervalMs - elapsed
                    )
                );
            }
        }
    };

    timer = setTimeout(tick, 0);
};

export const stopSimulator = async () => {

    running = false;

    if (timer) {

        clearTimeout(timer);

        timer = null;
    }

    if (currentTask) {

        await currentTask.catch(() => {});
    }

    console.log("Simulator stopped");
};