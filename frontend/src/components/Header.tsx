
"use client";

import {
    Wifi,
    ShieldCheck,
    Cpu,
    Radar,
    Clock,
    Server,
} from "lucide-react";

import type { SystemState } from "@/types/system";

interface HeaderProps {
    data: SystemState | null;
    connected: boolean;
    title: string;
}

export default function Header({
    data,
    connected,
    title,
}: HeaderProps) {

    const indicators = [
        {
            label: "Backend",
            active: connected,
            icon: Server,
        },
        {
            label: "MQTT",
            active: connected && !!data?.mqtt_connected,
            icon: Wifi,
        },
        {
            label: "TLS",
            active: connected && !!data?.tls_active,
            icon: ShieldCheck,
        },
        {
            label: "ESP32",
            active: connected && !!data?.device_online,
            icon: Cpu,
        },
        {
            label: "Radar",
            active: connected && !!data?.radar_online,
            icon: Radar,
        },
    ];

    const uptime = connected
        ? data?.uptime_seconds ?? 0
        : 0;

    const hours = Math.floor(uptime / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = uptime % 60;

    const uptimeText = [hours, minutes, seconds]
        .map((value) => String(value).padStart(2, "0"))
        .join(":");

    return (
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-b border-slate-800 bg-[#0b1018] px-6 py-4">

            <div>
                <h2 className="text-xl font-semibold text-white">
                    {title}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                    Real-time IoT Blind Spot Monitoring
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">

                {indicators.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.label}
                            className="flex items-center gap-2"
                        >
                            <Icon
                                size={16}
                                className={
                                    item.active
                                        ? "text-emerald-400"
                                        : "text-slate-600"
                                }
                            />

                            <div>
                                <p className="text-[10px] text-slate-500">
                                    {item.label}
                                </p>

                                <p
                                    className={`text-[11px] font-semibold ${item.active
                                            ? "text-emerald-400"
                                            : "text-red-400"
                                        }`}
                                >
                                    {item.active ? "ONLINE" : "OFFLINE"}
                                </p>
                            </div>
                        </div>
                    );
                })}

                <div className="flex items-center gap-2 border-l border-slate-800 pl-4">
                    <Clock size={16} className="text-slate-400" />

                    <div>
                        <p className="text-[10px] text-slate-500">
                            BACKEND UPTIME
                        </p>

                        <p className="font-mono text-xs text-slate-200">
                            {connected && data ? uptimeText : "--:--:--"}
                        </p>
                    </div>
                </div>

            </div>
        </header>
    );
}
