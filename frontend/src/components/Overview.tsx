
"use client";

import {
    Activity,
    Gauge,
    Ruler,
    ArrowDownLeft,
    ArrowUpRight,
    Database,
    CheckCircle2,
    AlertTriangle,
} from "lucide-react";

import type { SystemState } from "@/types/system";
import RadarView from "@/components/RadarView";
import LedStatus from "@/components/LedStatus";

interface OverviewProps {
    data: SystemState | null;
}

export default function Overview({ data }: OverviewProps) {
    const telemetry = data?.telemetry;
    const online = !!data?.device_online;
    const radarOnline = online && !!data?.radar_online;

    const risk = radarOnline
        ? telemetry?.risk ?? null
        : null;

    const riskColor =
        risk === null ? "#64748b" :
            risk >= 80 ? "#ef4444" :
                risk >= 60 ? "#f97316" :
                    risk >= 30 ? "#eab308" :
                        "#22c55e";

    const metrics = [
        {
            label: "Target Distance",
            value: radarOnline && telemetry?.distance != null
                ? `${telemetry.distance} m`
                : "--",
            icon: Ruler,
        },
        {
            label: "Target Speed",
            value: radarOnline && telemetry?.speed != null
                ? `${telemetry.speed} km/h`
                : "--",
            icon: Gauge,
        },
        {
            label: "Target Angle",
            value: radarOnline && telemetry?.angle != null
                ? `${telemetry.angle}°`
                : "--",
            icon: Activity,
        },
        {
            label: "Data Age",
            value: online && data?.data_age_ms != null
                ? `${data.data_age_ms} ms`
                : "--",
            icon: Activity,
        },
    ];

    const counters = [
        {
            label: "Received Messages",
            value: data?.counters.rx,
            icon: ArrowDownLeft,
            color: "text-cyan-400",
        },
        {
            label: "Published Commands",
            value: data?.counters.tx,
            icon: ArrowUpRight,
            color: "text-amber-400",
        },
        {
            label: "Acknowledgements",
            value: data?.counters.ack,
            icon: CheckCircle2,
            color: "text-emerald-400",
        },
        {
            label: "Saved Records",
            value: data?.counters.sql,
            icon: Database,
            color: "text-violet-400",
        },
        {
            label: "System Errors",
            value: data?.counters.errors,
            icon: AlertTriangle,
            color: "text-red-400",
        },
    ];

    const logColors: Record<string, string> = {
        RX: "text-cyan-400",
        TX: "text-amber-400",
        ACK: "text-emerald-400",
        SQL: "text-violet-400",
        RULE: "text-orange-400",
        ERROR: "text-red-400",
        TLS: "text-emerald-400",
        SECURITY: "text-emerald-400",
        DISCONNECT: "text-red-400",
    };

    return (
        <div className="space-y-5">

            {/* LIVE METRICS */}

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {metrics.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.label}
                            className="rounded-xl border border-slate-800 bg-[#0b1018] p-5"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-xs text-slate-400">
                                    {item.label}
                                </p>

                                <Icon
                                    size={18}
                                    className="text-cyan-400"
                                />
                            </div>

                            <p className="mt-4 font-mono text-2xl font-bold text-white">
                                {item.value}
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* RADAR AND RISK */}

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">

                <RadarView data={data} />

                <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                    <h3 className="font-semibold text-white">
                        Risk Assessment
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                        Real-time risk evaluation
                    </p>

                    <div className="mx-auto my-5 max-w-[240px]">

                        <svg viewBox="0 0 200 200" className="w-full">

                            <circle
                                cx="100"
                                cy="100"
                                r="80"
                                fill="none"
                                stroke="#1e293b"
                                strokeWidth="12"
                            />

                            <circle
                                cx="100"
                                cy="100"
                                r="80"
                                fill="none"
                                stroke={riskColor}
                                strokeWidth="12"
                                strokeLinecap="round"
                                strokeDasharray={`${(risk ?? 0) / 100 * 502.65} 502.65`}
                                transform="rotate(-90 100 100)"
                            />

                            <text
                                x="100"
                                y="100"
                                textAnchor="middle"
                                fill={riskColor}
                                fontSize="42"
                                fontWeight="bold"
                            >
                                {risk ?? "--"}
                            </text>

                            <text
                                x="100"
                                y="125"
                                textAnchor="middle"
                                fill="#64748b"
                                fontSize="12"
                            >
                                RISK SCORE / 100
                            </text>

                        </svg>

                    </div>

                    <p
                        className="text-center text-lg font-bold"
                        style={{ color: riskColor }}
                    >
                        {data?.risk_status ?? "WAITING"}
                    </p>

                    <div className="mt-5 grid grid-cols-4 gap-1 text-center text-[10px]">

                        {[
                            { label: "LOW", range: "0–29", color: "#22c55e" },
                            { label: "MEDIUM", range: "30–59", color: "#eab308" },
                            { label: "HIGH", range: "60–79", color: "#f97316" },
                            { label: "CRITICAL", range: "80–100", color: "#ef4444" },
                        ].map((item) => (
                            <div key={item.label}>

                                <div
                                    className="mb-2 h-1 rounded"
                                    style={{ backgroundColor: item.color }}
                                />

                                <p style={{ color: item.color }}>
                                    {item.label}
                                </p>

                                <p className="mt-1 text-slate-500">
                                    {item.range}
                                </p>

                            </div>
                        ))}

                    </div>

                </section>

                <LedStatus data={data} />

            </div>

            {/* MQTT COUNTERS */}

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">

                {counters.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.label}
                            className="rounded-xl border border-slate-800 bg-[#0b1018] p-4"
                        >

                            <Icon
                                size={20}
                                className={item.color}
                            />

                            <p className="mt-3 text-xs text-slate-400">
                                {item.label}
                            </p>

                            <p className={`mt-2 font-mono text-2xl font-bold ${item.color}`}>
                                {item.value?.toLocaleString("en-US") ?? "--"}
                            </p>

                        </div>
                    );
                })}

            </div>

            {/* LIVE EVENT LOG */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <div className="mb-4 flex items-center justify-between">

                    <div>
                        <h3 className="font-semibold text-white">
                            Live System Events
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                            MQTT communication and automatic actions
                        </p>
                    </div>

                    <span className={`text-xs ${data?.mqtt_connected
                            ? "text-emerald-400"
                            : "text-red-400"
                        }`}>
                        {data?.mqtt_connected ? "● LIVE" : "● OFFLINE"}
                    </span>

                </div>

                <div className="h-64 overflow-y-auto rounded-lg border border-slate-800 bg-[#070b11] p-3 font-mono text-xs">

                    {!data?.logs.length && (
                        <p className="text-slate-500">
                            Waiting for system events...
                        </p>
                    )}

                    {data?.logs.slice(0, 50).map((log, index) => (
                        <div
                            key={`${log.timestamp}-${index}`}
                            className="flex gap-3 border-b border-slate-900 py-2"
                        >

                            <span className="shrink-0 text-slate-600">
                                {log.timestamp
                                    ? new Date(log.timestamp).toLocaleTimeString("en-GB")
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

            </section>

        </div>
    );
}
