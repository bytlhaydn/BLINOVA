
"use client";

import type { SystemState } from "@/types/system";

interface LedStatusProps {
    data: SystemState | null;
}

export default function LedStatus({ data }: LedStatusProps) {
    const telemetry = data?.telemetry;
    const online = !!data?.device_online;

    const leds = [
        {
            name: "GREEN",
            description: "Low risk",
            color: "#22c55e",
            active: telemetry?.green_led,
        },
        {
            name: "YELLOW",
            description: "Medium risk",
            color: "#eab308",
            active: telemetry?.yellow_led,
        },
        {
            name: "RED",
            description: "High / Critical risk",
            color: "#ef4444",
            active: telemetry?.red_led,
        },
    ];

    return (
        <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

            <h3 className="font-semibold text-white">
                Physical LED Status
            </h3>

            <p className="mt-1 text-xs text-slate-500">
                ESP32 reported output state
            </p>

            <div className="my-6 grid grid-cols-3 gap-4">

                {leds.map((led) => {
                    const known =
                        online && typeof led.active === "boolean";

                    const active = known && led.active;

                    return (
                        <div
                            key={led.name}
                            className="flex flex-col items-center"
                        >

                            <div
                                className="h-12 w-12 rounded-full border-2 transition-all duration-100"
                                style={{
                                    backgroundColor: active
                                        ? led.color
                                        : "#111827",

                                    borderColor: active
                                        ? led.color
                                        : "#334155",

                                    boxShadow: active
                                        ? `0 0 24px ${led.color}70`
                                        : "none",
                                }}
                            />

                            <p className="mt-3 text-xs font-bold"
                                style={{ color: led.color }}>
                                {led.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                                {led.description}
                            </p>

                            <p className="mt-2 font-mono text-xs text-slate-300">
                                {!known ? "UNKNOWN" : active ? "ON" : "OFF"}
                            </p>

                        </div>
                    );
                })}

            </div>

            <div className="space-y-3 border-t border-slate-800 pt-4 text-sm">

                <div className="flex justify-between">
                    <span className="text-slate-500">
                        Warning Mode
                    </span>
                    <span className="font-mono text-slate-200">
                        {online ? telemetry?.warning_mode ?? "--" : "--"}
                    </span>
                </div>

                <div className="flex justify-between">
                    <span className="text-slate-500">
                        Last MQTT Command
                    </span>
                    <span className="font-mono text-cyan-400">
                        {online ? data?.last_command ?? "--" : "--"}
                    </span>
                </div>

                <div className="flex justify-between">
                    <span className="text-slate-500">
                        Last ACK
                    </span>
                    <span className="font-mono text-slate-200">
                        {online ? data?.last_ack ?? "--" : "--"}
                    </span>
                </div>

            </div>

        </section>
    );
}
