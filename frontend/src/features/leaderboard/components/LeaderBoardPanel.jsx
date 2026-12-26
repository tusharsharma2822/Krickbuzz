import {
    Trophy,
    Medal,
    RefreshCw,
    LoaderCircle
} from "lucide-react";

import { env } from "../../../config/env.js";

import useAuth from "../../../hooks/useAuth.js";
import useLeaderboard from "../../../hooks/useLeaderboard.js";

const rankColors = {
    1: "text-amber-600",
    2: "text-slate-500",
    3: "text-orange-700"
};

const LeaderboardPanel = ({
    matchId = env.DEMO_MATCH_ID,
    subscribe
}) => {
    const { user } = useAuth();

    const {
        leaderboard,
        loading,
        error,
        refresh
    } = useLeaderboard(
        matchId,
        subscribe
    );

    return (
        <section className="border
            border-slate-200 bg-white p-4">

            <div className="flex
                items-center justify-between">

                <div className="flex
                    items-center gap-2">

                    <Trophy
                        size={19}
                        className="text-amber-600"
                    />

                    <h2 className="text-base
                        font-bold text-slate-900">

                        Leaderboard
                    </h2>
                </div>

                <button
                    type="button"
                    aria-label="Refresh leaderboard"
                    disabled={loading}
                    onClick={() => void refresh()}
                    className="p-2 text-slate-500
                        hover:text-green-700"
                >
                    <RefreshCw
                        size={15}
                        className={
                            loading
                                ? "animate-spin"
                                : ""
                        }
                    />
                </button>
            </div>

            <p className="mt-1 text-xs
                text-slate-500">

                Fan rankings · Total points
            </p>

            {loading &&
                leaderboard.length === 0 && (
                    <div
                        role="status"
                        className="flex items-center
                            justify-center gap-2
                            py-8 text-sm
                            text-slate-500"
                    >
                        <LoaderCircle
                            size={17}
                            className="animate-spin"
                        />

                        Loading leaderboard...
                    </div>
                )
            }

            {error && (
                <div
                    role="alert"
                    className="mt-4 bg-red-50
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

            {!loading &&
                !error &&
                leaderboard.length === 0 && (
                    <div className="py-8
                        text-center">

                        <Trophy
                            size={30}
                            className="mx-auto
                                text-slate-300"
                        />

                        <p className="mt-2 text-sm
                            font-medium
                            text-slate-700">

                            No rankings yet
                        </p>

                        <p className="mt-1 text-xs
                            text-slate-500">

                            Submit predictions
                            to earn points.
                        </p>
                    </div>
                )
            }

            {leaderboard.length > 0 && (
                <div className="mt-4
                    max-h-96 overflow-auto">

                    <table className="w-full
                        text-left text-sm">

                        <thead className="sticky
                            top-0 bg-slate-100
                            text-xs text-slate-500">

                            <tr>
                                <th
                                    scope="col"
                                    className="p-2"
                                >
                                    Rank
                                </th>

                                <th
                                    scope="col"
                                    className="p-2"
                                >
                                    Fan
                                </th>

                                <th
                                    scope="col"
                                    className="p-2 text-right"
                                >
                                    Points
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {leaderboard.map(
                                (entry, index) => {
                                    const rank =
                                        entry.rank ??
                                        index + 1;

                                    const isCurrentUser =
                                        Boolean(user?.id) &&
                                        String(entry.userId) ===
                                            String(user.id);

                                    return (
                                        <tr
                                            key={entry.userId || rank}
                                            className={`border-b
                                                border-slate-100
                                                ${
                                                    isCurrentUser
                                                        ? "bg-green-50"
                                                        : ""
                                                }`}
                                        >
                                            <td className="p-2">

                                                <div className={`flex
                                                    items-center
                                                    gap-1
                                                    font-semibold
                                                    ${
                                                        rankColors[rank] ||
                                                        "text-slate-500"
                                                    }`}>

                                                    {rank <= 3 && (
                                                        <Medal size={15}/>
                                                    )}

                                                    {rank}
                                                </div>
                                            </td>

                                            <td className="p-2">

                                                <div className="font-medium
                                                    text-slate-800">

                                                    {entry.name}

                                                    {isCurrentUser && (
                                                        <span className="ml-1
                                                            text-xs
                                                            text-green-700">

                                                            (You)
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="text-[10px]
                                                    text-slate-500">

                                                    {entry.correctPredictions ?? 0}
                                                    {" / "}
                                                    {entry.totalPredictions ?? 0}
                                                    {" correct"}
                                                </div>
                                            </td>

                                            <td className="p-2
                                                text-right
                                                font-bold
                                                text-green-700">

                                                {entry.points}
                                            </td>
                                        </tr>
                                    );
                                }
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
};

export default LeaderboardPanel;