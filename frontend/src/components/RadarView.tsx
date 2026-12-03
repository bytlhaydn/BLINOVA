
"use client";

import type { SystemState } from "@/types/system";

interface RadarViewProps {
    data: SystemState | null;
}

export default function RadarView({ data }: RadarViewProps) {
    const telemetry = data?.telemetry;

    const online =
        !!data?.device_online && !!data?.radar_online;

    const distance = telemetry?.distance ?? null;
    const angle = telemetry?.angle ?? null;
    const risk = telemetry?.risk ?? null;

    const active =
        online &&
        distance !== null &&
        angle !== null &&
        risk !== null;

    const color =
        !active ? "#64748b" :
            risk >= 80 ? "#ef4444" :
                risk >= 60 ? "#f97316" :
                    risk >= 30 ? "#eab308" :
                        "#22c55e";

    const range = 10;
    const radius = 150;

    const radians = (angle ?? 0) * Math.PI / 180;

    const scaledDistance =
        Math.min(Math.max(distance ?? 0, 0), range)
        / range * radius;

    const targetX =
        200 + scaledDistance * Math.sin(radians);

    const targetY =
        190 - scaledDistance * Math.cos(radians);

    return (
        <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

            <div className="mb-4 flex items-center justify-between">
                <div>
                    <h3 className="font-semibold text-white">
                        Live Radar
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        HLK-LD2451 · 24 GHz
                    </p>
                </div>

                <span className={`text-xs font-semibold ${online ? "text-emerald-400" : "text-red-400"
                    }`}>
                    {online ? "● ONLINE" : "● OFFLINE"}
                </span>
            </div>

            <svg viewBox="0 0 400 250" className="w-full">

                <path
                    d="M 50 190 A 150 150 0 0 1 350 190 L 200 190 Z"
                    fill="#22d3ee"
                    fillOpacity="0.025"
                    stroke="#164e63"
                />

                {[30, 60, 90, 120, 150].map((r, i) => (
                    <g key={r}>
                        <path
                            d={`M ${200 - r} 190 A ${r} ${r} 0 0 1 ${200 + r} 190`}
                            fill="none"
                            stroke="#334155"
                            strokeDasharray="4 4"
                        />

                        <text
                            x="205"
                            y={185 - r}
                            fill="#64748b"
                            fontSize="9"
                        >
                            {(i + 1) * 2}m
                        </text>
                    </g>
                ))}

                {[-90, -60, -30, 0, 30, 60, 90].map((a) => {
                    const rad = a * Math.PI / 180;

                    return (
                        <line
                            key={a}
                            x1="200"
                            y1="190"
                            x2={200 + radius * Math.sin(rad)}
                            y2={190 - radius * Math.cos(rad)}
                            stroke="#1e293b"
                        />
                    );
                })}

                <rect
                    x="180"
                    y="185"
                    width="40"
                    height="55"
                    rx="10"
                    fill="#334155"
                    stroke="#94a3b8"
                />

                <rect
                    x="186"
                    y="195"
                    width="28"
                    height="15"
                    rx="3"
                    fill="#0f172a"
                />

                {active && (
                    <g>
                        <line
                            x1="200"
                            y1="190"
                            x2={targetX}
                            y2={targetY}
                            stroke={color}
                            strokeDasharray="5 5"
                        />

                        <circle
                            cx={targetX}
                            cy={targetY}
                            r="15"
                            fill={color}
                            opacity="0.15"
                        />

                        <circle
                            cx={targetX}
                            cy={targetY}
                            r="6"
                            fill={color}
                        />

                        <text
                            x={targetX}
                            y={targetY - 20}
                            fill={color}
                            fontSize="12"
                            textAnchor="middle"
                        >
                            {distance} m
                        </text>
                    </g>
                )}

            </svg>

            <div className="grid grid-cols-3 gap-3 border-t border-slate-800 pt-4">

                {[
                    { label: "Distance", value: active ? `${distance} m` : "--" },
                    { label: "Angle", value: active ? `${angle}°` : "--" },
                    { label: "SNR", value: active ? telemetry?.snr ?? "--" : "--" },
                ].map((item) => (
                    <div key={item.label}>
                        <p className="text-xs text-slate-500">
                            {item.label}
                        </p>
                        <p className="mt-1 font-mono text-lg text-white">
                            {item.value}
                        </p>
                    </div>
                ))}

            </div>

            <p className="mt-4 text-center text-xs font-semibold"
                style={{ color }}>
                {active
                    ? distance > range
                        ? "TARGET OUTSIDE DISPLAY RANGE"
                        : data?.risk_status
                    : online
                        ? "NO ACTIVE TARGET"
                        : "SENSOR UNAVAILABLE"}
            </p>

        </section>
    );
}
