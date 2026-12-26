import { useEffect, useState } from "react";

import {
    Activity,
    Radio,
    Server,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    LoaderCircle
} from "lucide-react";

import { env } from "../config/env.js";
import * as healthService from "../services/health.service.js";
import * as errorUtils from "../utils/error.js";

const HomePage = () => {
    const [status, setStatus] = useState("loading");
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        const verifyBackend = async () => {
            setStatus("loading");
            setError("");

            try {
                const data = await healthService.checkHealth(
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (data.status !== "ok") {
                    throw new Error("Invalid health response");
                }

                setStatus("online");
            } catch (err) {
                if (controller.signal.aborted) return;

                setStatus("offline");
                setError(errorUtils.getErrorMessage(err));
            }
        };

        verifyBackend();

        return () => controller.abort();
    }, [attempt]);

    return (
        <div className="min-h-screen bg-slate-50">

            <header className="bg-brand-900 text-white">
                <div className="mx-auto flex max-w-6xl
                    items-center justify-between px-4 py-5">

                    <div className="flex items-center gap-3">
                        <Activity size={30} />

                        <div>
                            <h1 className="text-xl font-bold">
                                {env.APP_NAME}
                            </h1>

                            <p className="text-xs text-emerald-200">
                                Every ball. Every moment.
                            </p>
                        </div>
                    </div>

                    <Radio size={22} />
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-8">

                <div className="mb-8">
                    <p className="mb-2 text-sm font-semibold
                        text-brand-600">
                        PHASE 14
                    </p>

                    <h2 className="text-3xl font-bold">
                        Frontend initialized
                    </h2>

                    <p className="mt-2 text-slate-500">
                        Your live cricket experience starts here.
                    </p>
                </div>

                <section className="grid gap-4 md:grid-cols-2">

                    <div className="rounded-xl border
                        border-slate-200 bg-white p-6 shadow-sm">

                        <div className="flex items-center gap-3">
                            <Server className="text-brand-600" />

                            <h3 className="font-semibold">
                                Backend Connectivity
                            </h3>
                        </div>

                        <div
                            className="mt-6"
                            role="status"
                            aria-live="polite"
                        >
                            {status === "loading" && (
                                <div className="flex items-center
                                    gap-2 text-slate-500">

                                    <LoaderCircle
                                        className="animate-spin"
                                        size={20}
                                    />

                                    Connecting to backend...
                                </div>
                            )}

                            {status === "online" && (
                                <div className="flex items-center
                                    gap-2 font-medium text-green-600">

                                    <CheckCircle2 size={20} />

                                    Backend Online
                                </div>
                            )}

                            {status === "offline" && (
                                <div className="flex items-center
                                    gap-2 text-red-600">

                                    <AlertCircle size={20} />

                                    Backend Unavailable
                                </div>
                            )}
                        </div>

                        {error && (
                            <p className="mt-3 text-sm text-red-500">
                                {error}
                            </p>
                        )}

                        <p className="mt-4 break-all text-xs
                            text-slate-500">
                            {env.API_BASE_URL}
                        </p>

                        <button
                            onClick={() => setAttempt(
                                previous => previous + 1
                            )}
                            disabled={status === "loading"}
                            className="mt-5 flex items-center gap-2
                                rounded-lg bg-brand-600 px-4 py-2
                                text-sm font-medium text-white
                                hover:bg-brand-700"
                        >
                            <RefreshCw size={16} />
                            Check Again
                        </button>

                    </div>

                    <div className="rounded-xl border
                        border-slate-200 bg-white p-6 shadow-sm">

                        <div className="flex items-center gap-3">
                            <Radio className="text-brand-600" />

                            <h3 className="font-semibold">
                                Live Match Configuration
                            </h3>
                        </div>

                        <div className="mt-6 space-y-4">

                            <div>
                                <p className="text-xs text-slate-500">
                                    Demo Match ID
                                </p>

                                <p className="font-medium">
                                    {env.DEMO_MATCH_ID}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-slate-500">
                                    WebSocket Endpoint
                                </p>

                                <p className="break-all text-sm">
                                    {env.WS_BASE_URL}
                                </p>
                            </div>

                            <p className="text-xs text-slate-500">
                                Live WebSocket integration
                                is scheduled for Phase 18.
                            </p>
                        </div>

                    </div>
                </section>
            </main>
        </div>
    );
};

export default HomePage;