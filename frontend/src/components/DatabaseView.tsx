
"use client";

import { useEffect, useState } from "react";

import {
    Database,
    HardDrive,
    RefreshCw,
    Download,
    Clock,
    CheckCircle2,
} from "lucide-react";

import { api } from "@/lib/api";

import type {
    DatabaseInfo,
    HistoryRecord,
} from "@/types/system";

function getRiskLevel(risk: number | null) {
    if (risk === null) return "NO TARGET";
    if (risk >= 80) return "CRITICAL";
    if (risk >= 60) return "HIGH";
    if (risk >= 30) return "MEDIUM";
    return "LOW";
}

function getRiskColor(risk: number | null) {
    if (risk === null) return "text-slate-500";
    if (risk >= 80) return "text-red-400";
    if (risk >= 60) return "text-orange-400";
    if (risk >= 30) return "text-yellow-400";
    return "text-emerald-400";
}

export default function DatabaseView() {

    const [info, setInfo] =
        useState<DatabaseInfo | null>(null);

    const [records, setRecords] =
        useState<HistoryRecord[]>([]);

    const [limit, setLimit] = useState(100);

    const [filter, setFilter] = useState("ALL");

    const [autoRefresh, setAutoRefresh] =
        useState(true);

    const [error, setError] =
        useState<string | null>(null);

    const [lastUpdate, setLastUpdate] =
        useState<string | null>(null);

    const [refreshKey, setRefreshKey] =
        useState(0);

    useEffect(() => {

        let active = true;
        let pending = false;

        async function load() {

            if (pending) return;

            pending = true;

            try {

                const [database, history] =
                    await Promise.all([
                        api.getDatabase(),
                        api.getHistory(limit),
                    ]);

                if (!active) return;

                setInfo(database);
                setRecords(history);

                setLastUpdate(
                    new Date().toLocaleTimeString("en-GB")
                );

                setError(null);

            } catch {

                if (active) {
                    setError(
                        "Unable to retrieve SQLite records"
                    );
                }

            } finally {
                pending = false;
            }
        }

        void load();

        const timer = autoRefresh
            ? setInterval(load, 2000)
            : null;

        return () => {

            active = false;

            if (timer) clearInterval(timer);

        };

    }, [limit, autoRefresh, refreshKey]);

    const filteredRecords = records.filter(
        (record) =>
            filter === "ALL" ||
            getRiskLevel(record.risk) === filter
    );

    function exportCSV() {

        const headers = [
            "id",
            "timestamp",
            "distance",
            "speed",
            "angle",
            "risk",
            "risk_level",
            "state",
        ];

        function escapeCSV(value: unknown) {
            const text = String(value ?? "");
            return `"${text.replace(/"/g, '""')}"`;
        }

        const rows = filteredRecords.map(
            (record) => [
                record.id,
                record.timestamp,
                record.distance,
                record.speed,
                record.angle,
                record.risk,
                getRiskLevel(record.risk),
                record.state,
            ].map(escapeCSV).join(",")
        );

        const csv = [
            headers.join(","),
            ...rows,
        ].join("\r\n");

        const blob = new Blob(
            ["\uFEFF", csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =
            `blinova_telemetry_${Date.now()}.csv`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    const databaseOnline =
        info !== null && error === null;

    const metrics = [
        {
            label: "Database Engine",
            value: info?.database ?? "--",
            icon: Database,
            color: "text-cyan-400",
        },
        {
            label: "Total Records",
            value:
                info?.total_records.toLocaleString("en-US")
                ?? "--",
            icon: HardDrive,
            color: "text-violet-400",
        },
        {
            label: "Database Size",
            value: info
                ? `${(info.size_bytes / 1024).toFixed(2)} KB`
                : "--",
            icon: HardDrive,
            color: "text-amber-400",
        },
        {
            label: "Database Status",
            value: databaseOnline
                ? "ONLINE"
                : "UNAVAILABLE",
            icon: CheckCircle2,
            color: databaseOnline
                ? "text-emerald-400"
                : "text-red-400",
        },
    ];

    return (
        <div className="space-y-5">

            {/* DATABASE OVERVIEW */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <div className="flex items-center gap-3">

                    <Database
                        size={28}
                        className="text-violet-400"
                    />

                    <div>

                        <h3 className="font-semibold text-white">
                            SQLite Database
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                            Persistent IoT telemetry storage
                        </p>

                    </div>

                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">

                    {metrics.map((metric) => {

                        const Icon = metric.icon;

                        return (

                            <div
                                key={metric.label}
                                className="rounded-lg border border-slate-800 bg-[#070b11] p-4"
                            >

                                <Icon
                                    size={20}
                                    className={metric.color}
                                />

                                <p className="mt-3 text-xs text-slate-500">
                                    {metric.label}
                                </p>

                                <p className={`mt-2 font-mono text-xl font-bold ${metric.color}`}>
                                    {metric.value}
                                </p>

                            </div>

                        );
                    })}

                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">

                    <div className="rounded-lg border border-slate-800 p-4">

                        <p className="text-xs text-slate-500">
                            Database File
                        </p>

                        <p className="mt-2 font-mono text-sm text-slate-300">
                            data/blinova.db
                        </p>

                    </div>

                    <div className="rounded-lg border border-slate-800 p-4">

                        <p className="text-xs text-slate-500">
                            Storage Policy
                        </p>

                        <p className="mt-2 text-sm text-slate-300">
                            Every second or on risk status change
                        </p>

                    </div>

                </div>

            </section>

            {/* TELEMETRY HISTORY */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <div className="flex flex-wrap items-center justify-between gap-4">

                    <div>

                        <h3 className="font-semibold text-white">
                            Telemetry History
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                            Recorded sensor measurements
                        </p>

                    </div>

                    <div className="flex flex-wrap items-center gap-2">

                        <button
                            onClick={() =>
                                setAutoRefresh((previous) => !previous)
                            }
                            className={`rounded-lg border px-3 py-2 text-xs ${autoRefresh
                                    ? "border-emerald-500/30 text-emerald-400"
                                    : "border-slate-700 text-slate-400"
                                }`}
                        >
                            {autoRefresh
                                ? "● AUTO REFRESH ON"
                                : "AUTO REFRESH OFF"}
                        </button>

                        <button
                            onClick={() =>
                                setRefreshKey((previous) => previous + 1)
                            }
                            className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:bg-slate-800"
                            aria-label="Refresh records"
                        >
                            <RefreshCw size={16} />
                        </button>

                        <button
                            onClick={exportCSV}
                            disabled={
                                filteredRecords.length === 0 || !!error
                            }
                            className="flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-400 disabled:opacity-40"
                        >
                            <Download size={15} />
                            Export CSV
                        </button>

                    </div>

                </div>

                {/* FILTER CONTROLS */}

                <div className="my-5 flex flex-wrap items-center justify-between gap-3">

                    <div className="flex flex-wrap gap-2">

                        {[
                            "ALL",
                            "LOW",
                            "MEDIUM",
                            "HIGH",
                            "CRITICAL",
                            "NO TARGET",
                        ].map((item) => (

                            <button
                                key={item}
                                onClick={() => setFilter(item)}
                                className={`rounded-md border px-3 py-1.5 text-xs ${filter === item
                                        ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                                        : "border-slate-800 text-slate-500 hover:text-white"
                                    }`}
                            >
                                {item}
                            </button>

                        ))}

                    </div>

                    <select
                        value={limit}
                        onChange={(event) =>
                            setLimit(Number(event.target.value))
                        }
                        className="rounded-lg border border-slate-700 bg-[#070b11] px-3 py-2 text-xs text-slate-300"
                    >
                        <option value={50}>Last 50 records</option>
                        <option value={100}>Last 100 records</option>
                        <option value={250}>Last 250 records</option>
                        <option value={500}>Last 500 records</option>
                        <option value={1000}>Last 1000 records</option>
                    </select>

                </div>

                {error && (

                    <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
                        {error}. Displayed records may be outdated.
                    </div>

                )}

                {/* DATA TABLE */}

                <div className="max-h-[550px] overflow-auto rounded-lg border border-slate-800">

                    <table className="w-full whitespace-nowrap text-left text-xs">

                        <thead className="sticky top-0 bg-[#111827] text-slate-400">

                            <tr>

                                {[
                                    "ID",
                                    "Timestamp",
                                    "Distance",
                                    "Speed",
                                    "Angle",
                                    "Risk",
                                    "Risk Level",
                                    "Target State",
                                ].map((heading) => (

                                    <th
                                        key={heading}
                                        className="px-4 py-4 font-medium"
                                    >
                                        {heading}
                                    </th>

                                ))}

                            </tr>

                        </thead>

                        <tbody className="font-mono">

                            {filteredRecords.map((record) => (

                                <tr
                                    key={record.id}
                                    className="border-b border-slate-800/60 text-slate-300 hover:bg-slate-800/30"
                                >

                                    <td className="px-4 py-3 text-slate-500">
                                        #{record.id}
                                    </td>

                                    <td className="px-4 py-3">
                                        {record.timestamp}
                                    </td>

                                    <td className="px-4 py-3">
                                        {record.distance != null
                                            ? `${record.distance} m`
                                            : "--"}
                                    </td>

                                    <td className="px-4 py-3">
                                        {record.speed != null
                                            ? `${record.speed} km/h`
                                            : "--"}
                                    </td>

                                    <td className="px-4 py-3">
                                        {record.angle != null
                                            ? `${record.angle}°`
                                            : "--"}
                                    </td>

                                    <td className={`px-4 py-3 font-bold ${getRiskColor(record.risk)}`}>
                                        {record.risk ?? "--"}
                                    </td>

                                    <td className={`px-4 py-3 ${getRiskColor(record.risk)}`}>
                                        {getRiskLevel(record.risk)}
                                    </td>

                                    <td className="px-4 py-3">
                                        {record.state}
                                    </td>

                                </tr>

                            ))}

                            {filteredRecords.length === 0 && (

                                <tr>

                                    <td
                                        colSpan={8}
                                        className="py-12 text-center text-slate-500"
                                    >
                                        No matching records found.
                                    </td>

                                </tr>

                            )}

                        </tbody>

                    </table>

                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">

                    <span>
                        Showing {filteredRecords.length} of {records.length} loaded records
                    </span>

                    <div className="flex items-center gap-2">

                        <Clock size={14} />

                        Last refresh: {lastUpdate ?? "--"}

                    </div>

                </div>

            </section>

            {/* SQL INFORMATION */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <h3 className="font-semibold text-white">
                    Database Operations
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                    SQL queries used by the history and count endpoints
                </p>

                <div className="mt-4 space-y-3">

                    <div className="rounded-lg border border-slate-800 bg-[#05080d] p-4 font-mono text-xs text-violet-400">

                        SELECT COUNT(*) FROM telemetry;

                    </div>

                    <div className="rounded-lg border border-slate-800 bg-[#05080d] p-4 font-mono text-xs text-cyan-400">

                        SELECT * FROM telemetry
                        ORDER BY id DESC LIMIT ?;

                    </div>

                </div>

            </section>

        </div>
    );
}
