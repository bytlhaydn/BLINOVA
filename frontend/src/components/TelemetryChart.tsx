
"use client";

import { useEffect, useRef, useState } from "react";

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine,
} from "recharts";

import {
    Activity,
    Ruler,
    Gauge,
    Radio,
    RotateCcw,
} from "lucide-react";

import type { SystemState } from "@/types/system";

interface TelemetryChartProps {
    data: SystemState | null;
}

interface ChartPoint {
    time: string;
    distance: number | null;
    speed: number | null;
    risk: number | null;
}

const MAX_POINTS = 60;

export default function TelemetryChart({
    data,
}: TelemetryChartProps) {

    const [points, setPoints] = useState<ChartPoint[]>([]);

    const latestData = useRef(data);

    useEffect(() => {
        latestData.current = data;
    }, [data]);

    useEffect(() => {

        const timer = setInterval(() => {

            const current = latestData.current;

            const telemetry = current?.telemetry;

            if (
                !current?.device_online ||
                !current?.radar_online ||
                !telemetry
            ) {
                return;
            }

            const point: ChartPoint = {
                time: new Date().toLocaleTimeString("en-GB"),
                distance: telemetry.distance ?? null,
                speed: telemetry.speed ?? null,
                risk: telemetry.risk ?? null,
            };

            setPoints((previous) =>
                [...previous, point].slice(-MAX_POINTS)
            );

        }, 1000);

        return () => clearInterval(timer);

    }, []);

    const online =
        !!data?.device_online && !!data?.radar_online;

    const telemetry = online
        ? data?.telemetry
        : null;

    const metrics = [
        {
            label: "Distance",
            value: telemetry?.distance != null
                ? `${telemetry.distance} m`
                : "--",
            icon: Ruler,
            color: "text-cyan-400",
        },
        {
            label: "Speed",
            value: telemetry?.speed != null
                ? `${telemetry.speed} km/h`
                : "--",
            icon: Gauge,
            color: "text-violet-400",
        },
        {
            label: "Angle",
            value: telemetry?.angle != null
                ? `${telemetry.angle}°`
                : "--",
            icon: Activity,
            color: "text-amber-400",
        },
        {
            label: "Signal Strength (SNR)",
            value: telemetry?.snr ?? "--",
            icon: Radio,
            color: "text-emerald-400",
        },
    ];

    const charts = [
        {
            title: "Target Distance",
            description: "Measured distance in meters",
            key: "distance",
            color: "#22d3ee",
            unit: " m",
        },
        {
            title: "Target Speed",
            description: "Measured target speed",
            key: "speed",
            color: "#a78bfa",
            unit: " km/h",
        },
        {
            title: "Risk Score",
            description: "Real-time risk assessment",
            key: "risk",
            color: "#f97316",
            unit: "",
        },
    ];

    return (
        <div className="space-y-5">

            {/* HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div>
                    <h3 className="text-lg font-semibold text-white">
                        Live Sensor Telemetry
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                        1-second sampling · Last 60 samples
                    </p>
                </div>

                <div className="flex items-center gap-4">

                    <span className={`text-xs font-semibold ${online
                            ? "text-emerald-400"
                            : "text-red-400"
                        }`}>
                        {online ? "● LIVE" : "● OFFLINE"}
                    </span>

                    <button
                        onClick={() => setPoints([])}
                        className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                    >
                        <RotateCcw size={14} />
                        Clear Charts
                    </button>

                </div>

            </div>

            {/* LIVE METRICS */}

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

                {metrics.map((metric) => {
                    const Icon = metric.icon;

                    return (
                        <div
                            key={metric.label}
                            className="rounded-xl border border-slate-800 bg-[#0b1018] p-5"
                        >

                            <div className="flex items-center justify-between">

                                <p className="text-xs text-slate-400">
                                    {metric.label}
                                </p>

                                <Icon
                                    size={18}
                                    className={metric.color}
                                />

                            </div>

                            <p className={`mt-4 font-mono text-2xl font-bold ${metric.color}`}>
                                {metric.value}
                            </p>

                        </div>
                    );
                })}

            </div>

            {/* LIVE CHARTS */}

            {charts.map((chart) => (

                <section
                    key={chart.key}
                    className="rounded-xl border border-slate-800 bg-[#0b1018] p-5"
                >

                    <h3 className="font-semibold text-white">
                        {chart.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                        {chart.description}
                    </p>

                    <div className="mt-5 h-56 min-w-0">

                        {points.length === 0 ? (

                            <div className="flex h-full items-center justify-center text-sm text-slate-500">
                                Waiting for sensor data...
                            </div>

                        ) : (

                            <ResponsiveContainer width="100%" height="100%">

                                <LineChart
                                    data={points}
                                    margin={{
                                        top: 10,
                                        right: 15,
                                        bottom: 0,
                                        left: 0,
                                    }}
                                >

                                    <CartesianGrid
                                        stroke="#1e293b"
                                        strokeDasharray="3 3"
                                    />

                                    <XAxis
                                        dataKey="time"
                                        stroke="#64748b"
                                        tick={{ fontSize: 10 }}
                                        minTickGap={30}
                                    />

                                    <YAxis
                                        stroke="#64748b"
                                        tick={{ fontSize: 11 }}
                                        domain={
                                            chart.key === "risk"
                                                ? [0, 100]
                                                : ["auto", "auto"]
                                        }
                                        unit={chart.unit}
                                    />

                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "#0f172a",
                                            border: "1px solid #334155",
                                            borderRadius: "8px",
                                            fontSize: "12px",
                                            color: "#e2e8f0",
                                        }}
                                        labelStyle={{
                                            color: "#94a3b8",
                                        }}
                                    />

                                    {chart.key === "risk" && (
                                        <>
                                            <ReferenceLine
                                                y={30}
                                                stroke="#eab308"
                                                strokeDasharray="4 4"
                                            />

                                            <ReferenceLine
                                                y={60}
                                                stroke="#f97316"
                                                strokeDasharray="4 4"
                                            />

                                            <ReferenceLine
                                                y={80}
                                                stroke="#ef4444"
                                                strokeDasharray="4 4"
                                            />
                                        </>
                                    )}

                                    <Line
                                        type="linear"
                                        dataKey={chart.key}
                                        name={chart.title}
                                        stroke={chart.color}
                                        strokeWidth={2}
                                        dot={false}
                                        activeDot={{ r: 4 }}
                                        connectNulls={false}
                                        isAnimationActive={false}
                                    />

                                </LineChart>

                            </ResponsiveContainer>

                        )}

                    </div>

                </section>

            ))}

            {/* RADAR PACKET STATISTICS */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <h3 className="font-semibold text-white">
                    Radar Packet Statistics
                </h3>

                <div className="mt-5 grid grid-cols-3 gap-4">

                    {[
                        {
                            label: "Target Packets",
                            value: telemetry?.target_packets,
                            color: "text-cyan-400",
                        },
                        {
                            label: "Empty Packets",
                            value: telemetry?.empty_packets,
                            color: "text-slate-300",
                        },
                        {
                            label: "Invalid Packets",
                            value: telemetry?.invalid_packets,
                            color: "text-red-400",
                        },
                    ].map((item) => (

                        <div key={item.label}>

                            <p className="text-xs text-slate-500">
                                {item.label}
                            </p>

                            <p className={`mt-2 font-mono text-2xl font-bold ${item.color}`}>
                                {item.value?.toLocaleString("en-US") ?? "--"}
                            </p>

                        </div>

                    ))}

                </div>

            </section>

        </div>
    );
}
