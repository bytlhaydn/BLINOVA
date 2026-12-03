
"use client";

import { useEffect, useState } from "react";

import {
    Server,
    ShieldCheck,
    ArrowDownLeft,
    ArrowUpRight,
    CheckCircle2,
    Terminal,
    RefreshCw,
    Wifi,
} from "lucide-react";

import { api } from "@/lib/api";

import type {
    SystemState,
    SystemInfo,
    SystemLog,
} from "@/types/system";

interface MqttMonitorProps {
    data: SystemState | null;
}

const filters = [
    "ALL",
    "START",
    "CONNECT",
    "DISCONNECT",
    "RX",
    "TX",
    "SUBSCRIBE",
    "ERROR",
    "STOP",
    "SYSTEM",
];

const logColors: Record<string, string> = {
    START: "text-emerald-400",
    CONNECT: "text-emerald-400",
    DISCONNECT: "text-red-400",
    RX: "text-cyan-400",
    TX: "text-amber-400",
    SUBSCRIBE: "text-violet-400",
    ERROR: "text-red-400",
    STOP: "text-red-400",
    SYSTEM: "text-slate-400",
};

export default function MqttMonitor({
    data,
}: MqttMonitorProps) {

    const [system, setSystem] =
        useState<SystemInfo | null>(null);

    const [logs, setLogs] =
        useState<SystemLog[]>([]);

    const [filter, setFilter] = useState("ALL");

    const [autoRefresh, setAutoRefresh] =
        useState(true);

    const [error, setError] =
        useState<string | null>(null);

    const [lastUpdate, setLastUpdate] =
        useState<string | null>(null);

    async function refresh() {
        try {

            const [systemInfo, brokerLogs] =
                await Promise.all([
                    api.getSystem(),
                    api.getBrokerLogs(500),
                ]);

            setSystem(systemInfo);
            setLogs([...brokerLogs].reverse());
            setLastUpdate(
                new Date().toLocaleTimeString("en-GB")
            );
            setError(null);

        } catch {
            setError("Unable to retrieve broker information");
        }
    }

    useEffect(() => {

        let active = true;
        let pending = false;

        async function load() {

            if (pending) return;

            pending = true;

            try {

                const [systemInfo, brokerLogs] =
                    await Promise.all([
                        api.getSystem(),
                        api.getBrokerLogs(500),
                    ]);

                if (!active) return;

                setSystem(systemInfo);
                setLogs([...brokerLogs].reverse());
                setLastUpdate(
                    new Date().toLocaleTimeString("en-GB")
                );
                setError(null);

            } catch {

                if (active) {
                    setError(
                        "Unable to retrieve broker information"
                    );
                }

            } finally {
                pending = false;
            }
        }

        void load();

        const timer = autoRefresh
            ? setInterval(load, 1000)
            : null;

        return () => {
            active = false;

            if (timer) clearInterval(timer);
        };

    }, [autoRefresh]);

    const connected = !!data?.mqtt_connected;
    const secure = connected && !!data?.tls_active;

    const filteredLogs = logs.filter(
        (log) => filter === "ALL" || log.type === filter
    );

    const topics = [
        {
            name: "Telemetry",
            topic: system?.topics.telemetry,
            direction: "ESP32 → Backend",
            color: "text-cyan-400",
        },
        {
            name: "Command",
            topic: system?.topics.command,
            direction: "Backend → ESP32",
            color: "text-amber-400",
        },
        {
            name: "Acknowledgement",
            topic: system?.topics.ack,
            direction: "ESP32 → Backend",
            color: "text-emerald-400",
        },
    ];

    const counters = [
        {
            label: "Telemetry Received",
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
            label: "ACK Received",
            value: data?.counters.ack,
            icon: CheckCircle2,
            color: "text-emerald-400",
        },
    ];

    return (
        <div className="space-y-5">

            {/* BROKER INFORMATION */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <div className="flex items-center justify-between">

                    <div className="flex items-center gap-3">

                        <Server
                            size={26}
                            className="text-cyan-400"
                        />

                        <div>

                            <h3 className="font-semibold text-white">
                                Mosquitto MQTT Broker
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                                Secure IoT message transport
                            </p>

                        </div>

                    </div>

                    <span className={`rounded-lg px-3 py-2 text-xs font-semibold ${connected
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-red-500/10 text-red-400"
                        }`}>
                        {connected
                            ? "● MQTT CONNECTED"
                            : "● MQTT DISCONNECTED"}
                    </span>

                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">

                    {[
                        {
                            label: "Broker Host",
                            value: system?.broker_host ?? "--",
                        },
                        {
                            label: "Broker Port",
                            value: system?.broker_port ?? "--",
                        },
                        {
                            label: "Protocol",
                            value: system?.protocol ?? "--",
                        },
                        {
                            label: "Encryption",
                            value: secure ? "TLS ACTIVE" : "INACTIVE",
                        },
                    ].map((item) => (

                        <div
                            key={item.label}
                            className="rounded-lg border border-slate-800 bg-[#070b11] p-4"
                        >

                            <p className="text-xs text-slate-500">
                                {item.label}
                            </p>

                            <p className="mt-2 font-mono text-sm font-semibold text-slate-200">
                                {item.value}
                            </p>

                        </div>

                    ))}

                </div>

                <div className="mt-5 flex flex-wrap gap-5 text-xs">

                    <div className="flex items-center gap-2">

                        <Wifi
                            size={16}
                            className={
                                connected
                                    ? "text-emerald-400"
                                    : "text-red-400"
                            }
                        />

                        <span className="text-slate-400">
                            MQTT connection
                        </span>

                    </div>

                    <div className="flex items-center gap-2">

                        <ShieldCheck
                            size={16}
                            className={
                                secure
                                    ? "text-emerald-400"
                                    : "text-red-400"
                            }
                        />

                        <span className="text-slate-400">
                            {secure
                                ? "Encrypted transport"
                                : "No active secure connection"}
                        </span>

                    </div>

                </div>

            </section>

            {/* MQTT TOPICS */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <h3 className="font-semibold text-white">
                    MQTT Topic Architecture
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                    Bidirectional device communication
                </p>

                <div className="mt-5 space-y-3">

                    {topics.map((item) => (

                        <div
                            key={item.name}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#070b11] p-4"
                        >

                            <div>

                                <p className="text-xs text-slate-500">
                                    {item.name}
                                </p>

                                <p className={`mt-2 break-all font-mono text-sm ${item.color}`}>
                                    {item.topic ?? "--"}
                                </p>

                            </div>

                            <span className="text-xs text-slate-400">
                                {item.direction}
                            </span>

                        </div>

                    ))}

                </div>

            </section>

            {/* MESSAGE COUNTERS */}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

                {counters.map((item) => {

                    const Icon = item.icon;

                    return (

                        <div
                            key={item.label}
                            className="rounded-xl border border-slate-800 bg-[#0b1018] p-5"
                        >

                            <Icon
                                size={22}
                                className={item.color}
                            />

                            <p className="mt-3 text-xs text-slate-400">
                                {item.label}
                            </p>

                            <p className={`mt-2 font-mono text-3xl font-bold ${item.color}`}>
                                {item.value?.toLocaleString("en-US") ?? "--"}
                            </p>

                        </div>

                    );
                })}

            </div>

            {/* LAST COMMAND AND ACK */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <h3 className="font-semibold text-white">
                    Command & Acknowledgement
                </h3>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">

                    <div className="rounded-lg border border-slate-800 bg-[#070b11] p-4">

                        <p className="text-xs text-slate-500">
                            Last Command
                        </p>

                        <p className="mt-2 font-mono text-lg text-amber-400">
                            {data?.last_command ?? "--"}
                        </p>

                    </div>

                    <div className="rounded-lg border border-slate-800 bg-[#070b11] p-4">

                        <p className="text-xs text-slate-500">
                            Last Device ACK
                        </p>

                        <p className="mt-2 break-all font-mono text-lg text-emerald-400">
                            {data?.last_ack ?? "--"}
                        </p>

                    </div>

                </div>

            </section>

            {/* BROKER LOG TERMINAL */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <div className="flex flex-wrap items-center justify-between gap-4">

                    <div className="flex items-center gap-3">

                        <Terminal
                            size={22}
                            className="text-cyan-400"
                        />

                        <div>

                            <h3 className="font-semibold text-white">
                                Mosquitto Broker Terminal
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                                Source: broker/mosquitto.log
                            </p>

                        </div>

                    </div>

                    <div className="flex items-center gap-3">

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
                            onClick={() => void refresh()}
                            className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:bg-slate-800"
                            aria-label="Refresh broker logs"
                        >
                            <RefreshCw size={16} />
                        </button>

                    </div>

                </div>

                {/* FILTERS */}

                <div className="my-5 flex flex-wrap gap-2">

                    {filters.map((item) => (

                        <button
                            key={item}
                            onClick={() => setFilter(item)}
                            className={`rounded-md border px-3 py-1.5 font-mono text-xs ${filter === item
                                    ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                                    : "border-slate-800 text-slate-500 hover:text-white"
                                }`}
                        >
                            {item}
                        </button>

                    ))}

                </div>

                {error && (

                    <div className="mb-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
                        {error}. Displayed logs may be outdated.
                    </div>

                )}

                <div className="h-[420px] overflow-auto rounded-lg border border-slate-800 bg-[#05080d] p-4 font-mono text-xs">

                    {filteredLogs.length === 0 && (

                        <p className="text-slate-500">
                            No matching broker events.
                        </p>

                    )}

                    {filteredLogs.map((log, index) => (

                        <div
                            key={`${log.timestamp}-${index}`}
                            className="flex gap-3 border-b border-slate-900 py-2"
                        >

                            <span className="shrink-0 text-slate-600">
                                {log.timestamp ?? "--"}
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

                <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500">

                    <span>
                        Showing {filteredLogs.length} / {logs.length} events
                    </span>

                    <span>
                        Last refresh: {lastUpdate ?? "--"}
                    </span>

                </div>

            </section>

        </div>
    );
}
