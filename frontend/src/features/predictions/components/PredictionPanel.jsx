import { useState } from "react";

import {
    Target,
    LockKeyhole,
    CheckCircle2,
    LoaderCircle
} from "lucide-react";

import { Link } from "react-router-dom";

import useAuth from "../../../hooks/useAuth.js";
import usePredictions from "../../../hooks/usePredictions.js";

import {
    PREDICTION_BUCKETS,
    getPredictionTarget,
    findExistingPrediction
} from "../../../utils/prediction.js";

import PredictionHistory from "./PredictionHistory.jsx";

const descriptions = {
    "0-5": "Low scoring",
    "6-10": "Medium scoring",
    "11+": "High scoring"
};

const PredictionPanel = ({
    match,
    balls = [],
    subscribe
}) => {
    const { user } = useAuth();

    const {
        predictions,
        loading,
        submitting,
        error,
        submit,
        refresh
    } = usePredictions({
        matchId: match?.matchId,
        user,
        subscribe
    });

    const [selection, setSelection] =
        useState(null);

    const target = getPredictionTarget(
        match,
        balls
    );

    const targetKey = target
        ? `${target.cycle}-${target.innings}-${target.over}`
        : "";

    const selectedBucket =
        selection?.targetKey === targetKey
            ? selection.bucket
            : "";

    const existingPrediction =
        findExistingPrediction(
            predictions,
            target
        );

    const canPredict = Boolean(
        user?.role === "fan" &&
        target &&
        !existingPrediction &&
        !loading &&
        !submitting
    );

    const handleSubmit = async () => {
        if (
            !canPredict ||
            !selectedBucket
        ) {
            return;
        }

        const success = await submit(
            target,
            selectedBucket
        );

        if (success) {
            setSelection(previous =>
                previous?.targetKey === targetKey
                    ? null
                    : previous
            );
        }
    };

    return (
        <section className="border
            border-slate-200 bg-white p-4">

            <div className="flex
                items-center gap-2">

                <Target
                    size={19}
                    className="text-green-700"
                />

                <h2 className="text-base
                    font-bold text-slate-900">

                    Predict the Next Over
                </h2>
            </div>

            <p className="mt-2 text-xs
                text-slate-500">

                Predict the runs scored
                and earn up to 10 points.
            </p>

            {target ? (
                <div className="mt-4 flex
                    items-center justify-between
                    bg-slate-100 p-3">

                    <span className="text-sm
                        font-semibold
                        text-slate-800">

                        Over {target.over + 1}
                    </span>

                    <span className="text-xs
                        text-slate-500">

                        Innings {target.innings}
                    </span>
                </div>
            ) : (
                <p className="mt-4 text-sm
                    text-slate-500">

                    Predictions are currently closed.
                </p>
            )}

            <div
                role="group"
                aria-label="Prediction options"
                className="mt-3 grid
                    grid-cols-3 gap-2"
            >
                {PREDICTION_BUCKETS.map(bucket => {
                    const selected =
                        selectedBucket === bucket ||
                        existingPrediction?.bucket === bucket;

                    return (
                        <button
                            key={bucket}
                            type="button"
                            aria-pressed={selected}
                            disabled={!canPredict}
                            onClick={() =>
                                setSelection({
                                    targetKey,
                                    bucket
                                })
                            }
                            className={`border
                                px-2 py-3
                                text-center
                                transition-colors
                                ${
                                    selected
                                        ? "border-green-700 bg-green-50 text-green-800"
                                        : "border-slate-200 bg-white text-slate-800"
                                }`}
                        >
                            <span className="block
                                text-lg font-bold">

                                {bucket}
                            </span>

                            <span className="block
                                text-[10px]
                                text-slate-500">

                                {descriptions[bucket]}
                            </span>
                        </button>
                    );
                })}
            </div>

            {!user ? (
                <Link
                    to="/login"
                    className="mt-4 block
                        bg-green-700 px-4 py-3
                        text-center text-sm
                        font-semibold text-white"
                >
                    Sign in to predict
                </Link>
            ) : user.role !== "fan" ? (
                <p className="mt-4 text-sm
                    text-slate-500">

                    Predictions are available
                    for fan accounts only.
                </p>
            ) : existingPrediction ? (
                <div
                    role="status"
                    className="mt-4 flex
                        items-center gap-2
                        bg-green-50 p-3
                        text-sm text-green-800"
                >
                    <CheckCircle2 size={16}/>

                    Prediction submitted:
                    {" "}
                    {existingPrediction.bucket}
                </div>
            ) : (
                <button
                    type="button"
                    disabled={
                        !canPredict ||
                        !selectedBucket
                    }
                    onClick={handleSubmit}
                    className="mt-4 flex w-full
                        items-center justify-center
                        gap-2 bg-green-700
                        px-4 py-3 text-sm
                        font-semibold text-white
                        disabled:bg-slate-300"
                >
                    {submitting ? (
                        <>
                            <LoaderCircle
                                size={16}
                                className="animate-spin"
                            />
                            Submitting...
                        </>
                    ) : (
                        <>
                            <LockKeyhole size={15}/>
                            Submit Prediction
                        </>
                    )}
                </button>
            )}

            {error && (
                <div
                    role="alert"
                    className="mt-3 bg-red-50
                        p-3 text-xs text-red-700"
                >
                    {error}

                    <button
                        type="button"
                        onClick={() => void refresh()}
                        className="ml-2 underline"
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="mt-3 flex
                justify-between gap-2
                text-[10px] text-slate-500">

                <span>Correct: +10</span>
                <span>Adjacent: +3</span>
                <span>Wrong: 0</span>
            </div>

            {user?.role === "fan" && (
                loading &&
                predictions.length === 0
                    ? (
                        <p className="mt-4 text-xs
                            text-slate-500">

                            Loading predictions...
                        </p>
                    )
                    : (
                        <PredictionHistory
                            predictions={predictions}
                        />
                    )
            )}
        </section>
    );
};

export default PredictionPanel;