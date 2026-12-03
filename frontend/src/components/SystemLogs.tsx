
"use client";

import { useState } from "react";

import {
    Terminal,
    Search,
    Pause,
    Play,
    Download,
    Activity,
    AlertTriangle,
    ArrowDownLeft,
    ArrowUpRight,
    CheckCircle2,
    Database,
} from "lucide-react";

import type {
    SystemState,
    SystemLog,
} from "@/types/system";

interface SystemLogsProps {
    data: SystemState | null;
}

const categories = [
    "ALL",
    "SYSTEM",
    "MQTT",
    "TLS",
    "SECURITY",
    "SUBSCRIBE",
    "RX",
    "TX",
    "ACK",
    "RULE",
    "SQL",
    "WEB",
    "DISCONNECT",
    "ERROR",
];

const logColors: Record<string, string> = {
    SYSTEM: "text-slate-300",
    MQTT: "text-blue-400",
    TLS: "text-emerald-400",
    SECURITY: "text-emerald-400",
    SUBSCRIBE: "text-violet-400",
    RX: "text-cyan-400",
    TX: "text-amber-400",
    ACK: "text-emerald-400",
    RULE: "text-orange-400",
    SQL: "text-violet-400",
    WEB: "text-blue-400",
    DISCONNECT: "text-red-400",
    ERROR: "text-red-400",
};

export default function SystemLogs({
    data,
}: SystemLogsProps) {

    const [filter, setFilter] = useState("ALL");

    const [search, setSearch] = useState("");

    const [paused, setPaused] = useState(false);

    const [frozenLogs, setFrozenLogs] =
        useState<SystemLog[]>([]);

    const logs = paused
        ? frozenLogs
        : data?.logs ?? [];

    const filteredLogs = logs.filter((log) => {

        const categoryMatch =
            filter === "ALL" || log.type === filter;

        const query = search.trim().toLowerCase();

        const searchMatch =
            !query ||
            `${log.type} ${log.message} ${log.timestamp ?? ""}`
                .toLowerCase()
                .includes(query);

        return categoryMatch && searchMatch;

    });

    function togglePause() {

        if (!paused) {
            setFrozenLogs([...(data?.logs ?? [])]);
            setPaused(true);
        } else {
            setPaused(false);
        }

    }

    function exportLogs() {

        const content = filteredLogs
            .map((log) =>
                `${log.timestamp ?? "--"} [${log.type}] ${log.message}`
            )
            .join("\r\n");

        const blob = new Blob(
            [content],
            { type: "text/plain;charset=utf-8" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = `blinova_logs_${Date.now()}.txt`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    }

    const counters = [
        {
            label: "Telemetry RX",
            value: data?.counters.rx,
            icon: ArrowDownLeft,
            color: "text-cyan-400",
        },
        {
            label: "Commands Queued",
            value: data?.counters.tx,
            icon: ArrowUpRight,
            color: "text-amber-400",
        },
        {
            label: "Device ACK",
            value: data?.counters.ack,
            icon: CheckCircle2,
            color: "text-emerald-400",
        },
        {
            label: "SQL Writes",
            value: data?.counters.sql,
            icon: Database,
            color: "text-violet-400",
        },
        {
            label: "Errors",
            value: data?.counters.errors,
            icon: AlertTriangle,
            color: "text-red-400",
        },
    ];

    return (
        <div className="space-y-5">

            {/* HEADER */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <div className="flex flex-wrap items-center justify-between gap-4">

                    <div className="flex items-center gap-4">

                        <Terminal
                            size={32}
                            className="text-cyan-400"
                        />

                        <div>

                            <h3 className="text-xl font-semibold text-white">
                                System Event Monitor
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                                Real-time backend activity and diagnostics
                            </p>

                        </div>

                    </div>

                    <div className="flex items-center gap-2">

                        <Activity
                            size={16}
                            className={
                                paused
                                    ? "text-amber-400"
                                    : data
                                        ? "text-emerald-400"
                                        : "text-red-400"
                            }
                        />

                        <span className={`text-xs font-bold ${paused
                                ? "text-amber-400"
                                : data
                                    ? "text-emerald-400"
                                    : "text-red-400"
                            }`}>

                            {paused
                                ? "PAUSED"
                                : data
                                    ? "LIVE STREAM"
                                    : "DISCONNECTED"}

                        </span>

                    </div>

                </div>

            </section>

            {/* COUNTERS */}

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">

                {counters.map((counter) => {

                    const Icon = counter.icon;

                    return (

                        <div
                            key={counter.label}
                            className="rounded-xl border border-slate-800 bg-[#0b1018] p-4"
                        >

                            <Icon
                                size={20}
                                className={counter.color}
                            />

                            <p className="mt-3 text-xs text-slate-500">
                                {counter.label}
                            </p>

                            <p className={`mt-2 font-mono text-2xl font-bold ${counter.color}`}>
                                {counter.value?.toLocaleString("en-US") ?? "--"}
                            </p>

                        </div>

                    );
                })}

            </div>

            {/* TERMINAL */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <div className="flex flex-wrap items-center justify-between gap-4">

                    <div>

                        <h3 className="font-semibold text-white">
                            Backend Event Terminal
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                            Source: FastAPI / MQTT service
                        </p>

                    </div>

                    <div className="flex flex-wrap items-center gap-2">

                        <button
                            onClick={togglePause}
                            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${paused
                                    ? "border-amber-500/30 text-amber-400"
                                    : "border-slate-700 text-slate-300"
                                }`}
                        >

                            {paused
                                ? <Play size={15} />
                                : <Pause size={15} />}

                            {paused ? "Resume" : "Pause"}

                        </button>

                        <button
                            onClick={exportLogs}
                            disabled={filteredLogs.length === 0}
                            className="flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-400 disabled:opacity-40"
                        >

                            <Download size={15} />

                            Export Logs

                        </button>

                    </div>

                </div>

                {/* SEARCH */}

                <div className="relative mt-5">

                    <Search
                        size={17}
                        className="absolute left-3 top-3 text-slate-500"
                    />

                    <input
                        type="text"
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        placeholder="Search system events..."
                        className="w-full rounded-lg border border-slate-700 bg-[#070b11] py-3 pl-10 pr-4 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-500"
                    />

                </div>

                {/* FILTERS */}

                <div className="my-5 flex flex-wrap gap-2">

                    {categories.map((category) => (

                        <button
                            key={category}
                            onClick={() => setFilter(category)}
                            className={`rounded-md border px-3 py-1.5 font-mono text-xs ${filter === category
                                    ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                                    : "border-slate-800 text-slate-500 hover:text-white"
                                }`}
                        >
                            {category}
                        </button>

                    ))}

                </div>

                {/* PAUSED WARNING */}

                {paused && (

                    <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-400">

                        Log display paused. Backend processing and
                        physical device control remain active.

                    </div>

                )}

                {/* LOG OUTPUT */}

                <div className="h-[520px] overflow-auto rounded-lg border border-slate-800 bg-[#05080d] p-4 font-mono text-xs">

                    {filteredLogs.length === 0 && (

                        <div className="flex h-full items-center justify-center text-slate-500">
                            No matching system events.
                        </div>

                    )}

                    {filteredLogs.map((log, index) => (

                        <div
                            key={`${log.timestamp}-${index}`}
                            className="flex gap-4 border-b border-slate-900 py-2.5 hover:bg-slate-900/40"
                        >

                            <span className="shrink-0 text-slate-600">

                                {log.timestamp
                                    ? new Date(log.timestamp)
                                        .toLocaleTimeString("en-GB", {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                            second: "2-digit",
                                            fractionalSecondDigits: 3,
                                        })
                                    : "--:--:--"}

                            </span>

                            <span className={`w-24 shrink-0 font-bold ${logColors[log.type] ?? "text-slate-400"
                                }`}>
                                [{log.type}]
                            </span>

                            <span className="break-all text-slate-300">
                                {log.message}
                            </span>

                        </div>

                    ))}

                </div>

                {/* FOOTER */}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">

                    <span>
                        Showing {filteredLogs.length} of {logs.length} events
                    </span>

                    <span>
                        Buffer capacity: 500 events
                    </span>

                    <span>
                        {paused
                            ? "Display paused"
                            : data
                                ? "WebSocket stream active"
                                : "WebSocket unavailable"}
                    </span>

                </div>

            </section>

        </div>
    );
}
