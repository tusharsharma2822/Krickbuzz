import Section from "../../../components/common/Section.jsx";

import {
    PREDICTION_BUCKETS
} from "../../../config/constants.js";

const PredictionPanel = () => {
    return (
        <Section title="Predict the next over">

            <p className="text-sm text-slate-600">
                How many runs will be scored in the next over?
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">

                {PREDICTION_BUCKETS.map((bucket) => (
                    <button
                        key={bucket}
                        disabled
                        className="border border-slate-300
                            bg-slate-50 py-3 text-sm
                            font-semibold"
                    >
                        {bucket}
                    </button>
                ))}
            </div>

            <button
                disabled
                className="mt-4 w-full bg-brand-700
                    px-4 py-3 text-sm font-semibold
                    text-white"
            >
                Submit prediction
            </button>

            <p className="mt-3 text-xs text-slate-500">
                Correct prediction: +10 points.
                Adjacent prediction: +3 points.
            </p>

            <p className="mt-2 text-xs text-slate-500">
                Prediction integration pending.
            </p>
        </Section>
    );
};

export default PredictionPanel;