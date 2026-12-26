import { RefreshCw } from "lucide-react";

import { env } from "../config/env.js";

import useLiveMatch from "../hooks/useLiveMatch.js";

import Scoreboard from "../features/scoreboard/components/Scoreboard.jsx";
import CommentaryPanel from "../features/commentary/components/CommentaryPanel.jsx";
import PredictionPanel from "../features/predictions/components/PredictionPanel.jsx";
import LeaderboardPanel from "../features/leaderboard/components/LeaderBoardPanel.jsx";
import ChatPanel from "../features/chat/components/ChatPanel.jsx";
import AskPanel from "../features/ask/components/AskPanel.jsx";

import LoadingState from "../components/common/LoadingState.jsx";
import ErrorState from "../components/common/ErrorState.jsx";
import ConnectionStatus from "../components/common/ConnectionStatus.jsx";

const HomePage = () => {
    const {
        match,
        balls,
        loading,
        refreshing,
        error,
        connectionStatus,
        subscribe,
        refresh,
        retry
    } = useLiveMatch(env.DEMO_MATCH_ID);

    if (loading) {
        return (
            <LoadingState
                message="Loading live match..."
            />
        );
    }

    if (!match && error) {
        return (
            <ErrorState
                message={error}
                onRetry={retry}
            />
        );
    }

    if (!match) {
        return (
            <ErrorState
                message="No match available."
                onRetry={retry}
            />
        );
    }

    return (
        <div className="space-y-5">

            <div className="flex flex-wrap
                items-center justify-between
                gap-3">

                <div>
                    <h1 className="text-2xl
                        font-bold text-slate-900">

                        Live Cricket Scores
                    </h1>

                    <p className="mt-1 text-xs
                        text-slate-500">

                        Match centre
                    </p>
                </div>

                <div className="flex flex-wrap
                    items-center gap-2">

                    <ConnectionStatus
                        status={connectionStatus}
                    />

                    <button
                        type="button"
                        onClick={refresh}
                        disabled={refreshing}
                        aria-label="Refresh match"
                        className="flex items-center
                            gap-2 border
                            border-slate-200
                            bg-white px-3 py-2
                            text-sm font-medium
                            text-slate-700"
                    >
                        <RefreshCw
                            size={16}
                            className={
                                refreshing
                                    ? "animate-spin"
                                    : ""
                            }
                        />

                        {refreshing
                            ? "Refreshing..."
                            : "Refresh"}
                    </button>
                </div>
            </div>

            {connectionStatus ===
                "reconnecting" && (
                    <div className="border
                        border-amber-200
                        bg-amber-50 p-3
                        text-sm text-amber-800">

                        Live connection interrupted.
                        Reconnecting automatically.
                        Showing the last available score.
                    </div>
                )
            }

            {error && (
                <div
                    role="alert"
                    className="border
                        border-amber-200
                        bg-amber-50 p-3
                        text-sm text-amber-800"
                >
                    Match synchronization failed.
                    Showing the last available data.
                    {" "}
                    {error}
                </div>
            )}

            <div className="grid min-w-0
                grid-cols-1 gap-5
                lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">

                <div className="min-w-0 space-y-5">

                    <Scoreboard
                        match={match}
                        balls={balls}
                    />

                    <CommentaryPanel
                        key={match.cycle}
                        match={match}
                        balls={balls}
                    />
                </div>

                <aside className="min-w-0 space-y-5">

                    <PredictionPanel
                        match={match}
                        balls={balls}
                        subscribe={subscribe}
                    />

                    <LeaderboardPanel
                        matchId={match.matchId}
                        subscribe={subscribe}
                    />

                    <AskPanel
                        matchId={match.matchId}
                    />

                    <ChatPanel
                        matchId={match.matchId}
                        subscribe={subscribe}
                        connectionStatus={
                            connectionStatus
                        }
                    />
                </aside>
            </div>
        </div>
    );
};

export default HomePage;