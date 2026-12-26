import {
    getCurrentOverBalls,
    getBallLabel,
    getBallClass
} from "../../../utils/cricket.js";

const CurrentOver = ({
    match,
    balls = []
}) => {
    const deliveries = getCurrentOverBalls(
        match,
        balls
    );

    const legalDeliveries = deliveries.filter(
        ball => ball.isLegal
    ).length;

    const remaining = Math.max(
        0,
        6 - legalDeliveries
    );

    return (
        <section className="border-t
            border-slate-200 pt-4">

            <h3 className="mb-3 text-xs
                font-semibold uppercase
                tracking-wider text-slate-500">

                This over
            </h3>

            <div className="flex flex-wrap
                items-center gap-2">

                {deliveries.map(ball => (
                    <span
                        key={ball.seq}
                        title={`Delivery ${ball.over}.${ball.ball}`}
                        className={`flex h-8 w-8
                            items-center justify-center
                            rounded-full text-xs
                            font-bold ${getBallClass(ball)}`}
                    >
                        {getBallLabel(ball)}
                    </span>
                ))}

                {Array.from({
                    length: remaining
                }, (_, index) => (
                    <span
                        key={`remaining-${index}`}
                        aria-hidden="true"
                        className="h-8 w-8 rounded-full
                            border border-dashed
                            border-slate-300"
                    />
                ))}
            </div>
        </section>
    );
};

export default CurrentOver;