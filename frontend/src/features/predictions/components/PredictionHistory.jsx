import {
    CheckCircle2,
    Clock3,
    XCircle
} from "lucide-react";

import {
    calculateTotalPoints
} from "../../../utils/prediction.js";

const PredictionHistory = ({
    predictions = []
}) => {
    const totalPoints =
        calculateTotalPoints(predictions);

    return (
        <div className="mt-5 border-t
            border-slate-200 pt-4">

            <div className="mb-3 flex
                items-center justify-between">

                <h3 className="text-sm
                    font-semibold text-slate-900">

                    My Predictions
                </h3>

                <span className="text-sm
                    font-bold text-green-700">

                    {totalPoints} pts
                </span>
            </div>

            {predictions.length === 0 ? (
                <p className="py-3 text-sm
                    text-slate-500">

                    No predictions submitted yet.
                </p>
            ) : (
                <div className="max-h-72
                    space-y-2 overflow-y-auto">

                    {predictions.map(prediction => {
                        const settled =
                            prediction.status === "settled";

                        const cancelled =
                            prediction.status === "cancelled";

                        const Icon = settled
                            ? CheckCircle2
                            : cancelled
                                ? XCircle
                                : Clock3;

                        return (
                            <div
                                key={
                                    prediction.id ||
                                    prediction._id ||
                                    `${prediction.cycle}-${prediction.innings}-${prediction.over}`
                                }
                                className="border
                                    border-slate-200
                                    bg-slate-50 p-3"
                            >
                                <div className="flex
                                    items-center
                                    justify-between
                                    gap-2">

                                    <span className="text-xs
                                        font-semibold
                                        text-slate-700">

                                        Match {prediction.cycle}
                                        {" · "}
                                        Innings {prediction.innings}
                                        {" · "}
                                        Over {prediction.over + 1}
                                    </span>

                                    <span className="flex
                                        items-center gap-1
                                        text-xs
                                        capitalize
                                        text-slate-500">

                                        <Icon size={13}/>

                                        {prediction.status}
                                    </span>
                                </div>

                                <div className="mt-2 flex
                                    items-center
                                    justify-between">

                                    <span className="text-sm
                                        text-slate-600">

                                        Pick: {prediction.bucket} runs
                                    </span>

                                    {settled && (
                                        <span className="text-sm
                                            font-bold
                                            text-green-700">

                                            +{prediction.points} pts
                                        </span>
                                    )}
                                </div>

                                {settled && (
                                    <p className="mt-1
                                        text-xs
                                        text-slate-500">

                                        Actual runs:
                                        {" "}
                                        {prediction.actualRuns}
                                    </p>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default PredictionHistory;