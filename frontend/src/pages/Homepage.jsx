import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

import { env } from "../config/env.js";

import * as matchService from "../services/match.service.js";
import * as errorUtils from "../utils/error.js";

import LoadingState from "../components/common/LoadingState.jsx";
import ErrorState from "../components/common/ErrorState.jsx";

import Scoreboard from "../features/scoreboard/components/Scoreboard.jsx";
import CommentaryPanel from "../features/commentary/components/CommentaryPanel.jsx";
import PredictionPanel from "../features/predictions/components/PredictionPanel.jsx";
import LeaderboardPanel from "../features/leaderboard/components/LeaderBoardPanel.jsx";
import ChatPanel from "../features/chat/components/ChatPanel.jsx";
import AskPanel from "../features/ask/components/AskPanel.jsx";

const HomePage = () => {
    const [match, setMatch] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);

    const refreshMatch = () => {
        setAttempt((previous) => previous + 1);
    };

    useEffect(() => {
        const controller = new AbortController();

        const fetchMatch = async () => {
            setLoading(true);
            setError("");

            try {
                const data = await matchService.getMatch(
                    env.DEMO_MATCH_ID,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (!data) {
                    throw new Error("Match data unavailable");
                }

                setMatch(data);
            } catch (err) {
                if (controller.signal.aborted) return;

                setError(
                    errorUtils.getErrorMessage(err)
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchMatch();

        return () => controller.abort();
    }, [attempt]);

    return (
        <div className="space-y-4">

            <div className="flex items-center
                justify-between gap-3">

                <h2 className="text-xl font-bold">
                    Live Cricket Scores
                </h2>

                <button
                    onClick={refreshMatch}
                    disabled={loading}
                    className="flex items-center gap-2
                        border border-slate-300
                        bg-white px-3 py-2
                        text-xs font-medium"
                >
                    <RefreshCw
                        size={15}
                        className={
                            loading ? "animate-spin" : ""
                        }
                    />

                    Refresh
                </button>
            </div>

            <div className="grid items-start gap-4
                lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">

                <div className="min-w-0 space-y-4">

                    {loading ? (
                        <div className="border
                            border-slate-200 bg-white">

                            <LoadingState
                                message="Loading live match..."
                            />
                        </div>
                    ) : error ? (
                        <div className="border
                            border-slate-200 bg-white">

                            <ErrorState
                                message={error}
                                onRetry={refreshMatch}
                            />
                        </div>
                    ) : (
                        <Scoreboard match={match} />
                    )}

                    <CommentaryPanel />

                    <ChatPanel />
                </div>

                <aside className="min-w-0 space-y-4">

                    <PredictionPanel />

                    <LeaderboardPanel />

                    <AskPanel />
                </aside>
            </div>
        </div>
    );
};

export default HomePage;