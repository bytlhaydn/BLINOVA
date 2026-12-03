
"use client";

import {
    Radar,
    Cpu,
    Server,
    Database,
    BrainCircuit,
    Monitor,
    Lightbulb,
    ShieldCheck,
    ArrowRight,
    ArrowDown,
    ArrowLeft,
    CheckCircle2,
    Network,
} from "lucide-react";

import type { SystemState } from "@/types/system";

interface ArchitectureViewProps {
    data: SystemState | null;
}

export default function ArchitectureView({
    data,
}: ArchitectureViewProps) {

    const deviceOnline = !!data?.device_online;
    const radarOnline = !!data?.radar_online;
    const mqttOnline = !!data?.mqtt_connected;
    const tlsActive = !!data?.tls_active;

    const telemetry = deviceOnline
        ? data?.telemetry
        : null;

    const nodes = [
        {
            title: "Radar Sensor",
            technology: "HLK-LD2451",
            description: "Distance, speed, angle and target detection",
            icon: Radar,
            active: radarOnline,
            status: radarOnline ? "ONLINE" : "OFFLINE",
        },
        {
            title: "Edge Device",
            technology: "ESP32",
            description: "UART parsing, local risk and LED control",
            icon: Cpu,
            active: deviceOnline,
            status: deviceOnline ? "ONLINE" : "OFFLINE",
        },
        {
            title: "MQTT Broker",
            technology: "Mosquitto",
            description: "Bidirectional MQTT message transport",
            icon: Server,
            active: mqttOnline,
            status: mqttOnline ? "CONNECTED" : "DISCONNECTED",
        },
        {
            title: "Application Backend",
            technology: "FastAPI / Python",
            description: "Telemetry processing and automatic actions",
            icon: BrainCircuit,
            active: data !== null,
            status: data ? "ONLINE" : "OFFLINE",
        },
    ];

    const steps = [
        {
            number: "01",
            title: "Sense",
            description:
                "Radar detects moving targets and measures distance, speed and angle.",
            icon: Radar,
            color: "text-cyan-400",
            value: radarOnline ? "SENSOR ONLINE" : "UNAVAILABLE",
        },
        {
            number: "02",
            title: "Transmit",
            description:
                "ESP32 publishes JSON telemetry through the MQTT broker.",
            icon: Network,
            color: "text-blue-400",
            value: `${data?.counters.rx ?? "--"} received messages`,
        },
        {
            number: "03",
            title: "Store",
            description:
                "Python stores telemetry in the SQLite database.",
            icon: Database,
            color: "text-violet-400",
            value: `${data?.counters.sql ?? "--"} saved records`,
        },
        {
            number: "04",
            title: "Decide",
            description:
                "The backend evaluates risk thresholds and selects an automatic command.",
            icon: BrainCircuit,
            color: "text-orange-400",
            value: data?.risk_status ?? "WAITING",
        },
        {
            number: "05",
            title: "Act",
            description:
                "ESP32 receives the command and controls physical warning LEDs.",
            icon: Lightbulb,
            color: "text-yellow-400",
            value: data?.last_command ?? "NO COMMAND",
        },
        {
            number: "06",
            title: "Confirm",
            description:
                "ESP32 publishes an acknowledgement back to the application.",
            icon: CheckCircle2,
            color: "text-emerald-400",
            value: data?.last_ack ?? "WAITING",
        },
    ];

    return (
        <div className="space-y-5">

            {/* ARCHITECTURE HEADER */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-6">

                <div className="flex flex-wrap items-center justify-between gap-4">

                    <div className="flex items-center gap-4">

                        <Network
                            size={34}
                            className="text-cyan-400"
                        />

                        <div>

                            <h3 className="text-xl font-semibold text-white">
                                System Architecture
                            </h3>

                            <p className="mt-1 text-sm text-slate-500">
                                End-to-end IoT closed-loop monitoring and control
                            </p>

                        </div>

                    </div>

                    <span className={`text-xs font-semibold ${tlsActive
                            ? "text-emerald-400"
                            : "text-slate-500"
                        }`}>
                        {tlsActive
                            ? "● SECURE MQTT TRANSPORT"
                            : "● MQTT SECURITY UNVERIFIED"}
                    </span>

                </div>

            </section>

            {/* MAIN DATA FLOW */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-6">

                <h3 className="font-semibold text-white">
                    End-to-End Data Flow
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                    Hardware, communication and application layers
                </p>

                <div className="mt-6 flex flex-col items-stretch gap-3 xl:flex-row xl:items-center">

                    {nodes.map((node, index) => {

                        const Icon = node.icon;

                        return (

                            <div
                                key={node.title}
                                className="flex min-w-0 flex-1 flex-col items-stretch gap-3 xl:flex-row xl:items-center"
                            >

                                <div className="min-h-48 flex-1 rounded-xl border border-slate-700 bg-[#070b11] p-4">

                                    <Icon
                                        size={28}
                                        className={
                                            node.active
                                                ? "text-cyan-400"
                                                : "text-slate-600"
                                        }
                                    />

                                    <p className="mt-4 text-sm font-semibold text-white">
                                        {node.title}
                                    </p>

                                    <p className="mt-1 font-mono text-xs text-cyan-400">
                                        {node.technology}
                                    </p>

                                    <p className="mt-3 text-xs leading-relaxed text-slate-500">
                                        {node.description}
                                    </p>

                                    <p className={`mt-4 text-[10px] font-bold ${node.active
                                            ? "text-emerald-400"
                                            : "text-red-400"
                                        }`}>
                                        ● {node.status}
                                    </p>

                                </div>

                                {index < nodes.length - 1 && (

                                    <div className="flex shrink-0 flex-col items-center gap-1">

                                        <span className="font-mono text-[10px] text-slate-500">
                                            {index === 0 ? "UART" : "MQTT/TLS"}
                                        </span>

                                        <ArrowRight
                                            size={22}
                                            className="hidden text-cyan-500 xl:block"
                                        />

                                        <ArrowDown
                                            size={22}
                                            className="text-cyan-500 xl:hidden"
                                        />

                                    </div>

                                )}

                            </div>

                        );
                    })}

                </div>

                {/* APPLICATION LAYER */}

                <div className="my-5 flex justify-center">

                    <ArrowDown
                        size={24}
                        className="text-slate-600"
                    />

                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                    <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-5">

                        <Database
                            size={26}
                            className="text-violet-400"
                        />

                        <h4 className="mt-3 font-semibold text-white">
                            Persistent Storage
                        </h4>

                        <p className="mt-1 text-xs text-slate-400">
                            SQLite Database
                        </p>

                        <p className="mt-4 font-mono text-xl text-violet-400">
                            {data?.counters.sql ?? "--"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                            Records saved during backend session
                        </p>

                    </div>

                    <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5">

                        <Monitor
                            size={26}
                            className="text-cyan-400"
                        />

                        <h4 className="mt-3 font-semibold text-white">
                            BLINOVA Control Center
                        </h4>

                        <p className="mt-1 text-xs text-slate-400">
                            Next.js / WebSocket / REST API
                        </p>

                        <p className={`mt-4 font-mono text-sm ${data ? "text-emerald-400" : "text-red-400"
                            }`}>
                            {data ? "LIVE DATA RECEIVED" : "WAITING FOR DATA"}
                        </p>

                    </div>

                </div>

            </section>

            {/* CLOSED LOOP */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-6">

                <div className="flex items-center gap-3">

                    <BrainCircuit
                        size={24}
                        className="text-orange-400"
                    />

                    <div>

                        <h3 className="font-semibold text-white">
                            Close the Loop
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                            Automatic sensor-to-actuator feedback cycle
                        </p>

                    </div>

                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {steps.map((step) => {

                        const Icon = step.icon;

                        return (

                            <div
                                key={step.number}
                                className="rounded-xl border border-slate-800 bg-[#070b11] p-5"
                            >

                                <div className="flex items-center justify-between">

                                    <Icon
                                        size={26}
                                        className={step.color}
                                    />

                                    <span className="font-mono text-xl font-bold text-slate-700">
                                        {step.number}
                                    </span>

                                </div>

                                <h4 className="mt-4 font-semibold text-white">
                                    {step.title}
                                </h4>

                                <p className="mt-2 min-h-12 text-xs leading-relaxed text-slate-400">
                                    {step.description}
                                </p>

                                <div className={`mt-4 break-all rounded-lg border border-slate-800 p-3 font-mono text-xs ${step.color}`}>
                                    {step.value}
                                </div>

                            </div>

                        );
                    })}

                </div>

                <div className="mt-5 flex items-center justify-center gap-3 rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-4">

                    <ArrowLeft
                        size={20}
                        className="text-cyan-400"
                    />

                    <span className="text-center text-xs text-cyan-400">
                        Continuous sensing and feedback cycle
                    </span>

                </div>

            </section>

            {/* RULE ENGINE */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <h3 className="font-semibold text-white">
                    Automatic Decision Rules
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                    Backend risk classification and MQTT command selection
                </p>

                <div className="mt-5 overflow-auto rounded-lg border border-slate-800">

                    <table className="w-full whitespace-nowrap text-left text-xs">

                        <thead className="bg-[#111827] text-slate-400">

                            <tr>

                                <th className="p-4">Risk Score</th>
                                <th className="p-4">Classification</th>
                                <th className="p-4">MQTT Command</th>
                                <th className="p-4">Local Warning</th>

                            </tr>

                        </thead>

                        <tbody className="font-mono">

                            {[
                                {
                                    range: "0 - 29",
                                    status: "LOW",
                                    command: "CLEAR",
                                    led: "GREEN",
                                    color: "text-emerald-400",
                                },
                                {
                                    range: "30 - 59",
                                    status: "MEDIUM",
                                    command: "CLEAR",
                                    led: "YELLOW",
                                    color: "text-yellow-400",
                                },
                                {
                                    range: "60 - 79",
                                    status: "HIGH",
                                    command: "HIGH",
                                    led: "RED",
                                    color: "text-orange-400",
                                },
                                {
                                    range: "80 - 100",
                                    status: "CRITICAL",
                                    command: "CRITICAL",
                                    led: "RED",
                                    color: "text-red-400",
                                },
                            ].map((rule) => (

                                <tr
                                    key={rule.status}
                                    className={`border-t border-slate-800 ${data?.risk_status === rule.status
                                            ? "bg-cyan-500/5"
                                            : ""
                                        }`}
                                >

                                    <td className="p-4 text-slate-300">
                                        {rule.range}
                                    </td>

                                    <td className={`p-4 ${rule.color}`}>
                                        {rule.status}
                                    </td>

                                    <td className="p-4 text-cyan-400">
                                        {rule.command}
                                    </td>

                                    <td className={`p-4 ${rule.color}`}>
                                        {rule.led}
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

                <div className="mt-4 rounded-lg border border-slate-800 bg-[#070b11] p-4">

                    <p className="text-xs text-slate-500">
                        Current Rule Evaluation
                    </p>

                    <p className="mt-2 font-mono text-sm text-cyan-400">
                        Risk: {telemetry?.risk ?? "--"}
                        {" | "}
                        Status: {data?.risk_status ?? "WAITING"}
                        {" | "}
                        Command: {data?.last_command ?? "--"}
                    </p>

                </div>

                <p className="mt-3 text-xs text-slate-500">
                    CLEAR removes the remote warning request.
                    It does not disable local ESP32 safety logic.
                </p>

            </section>

            {/* FAILSAFE */}

            <section className="rounded-xl border border-emerald-500/20 bg-[#0b1018] p-5">

                <div className="flex items-center gap-3">

                    <ShieldCheck
                        size={26}
                        className="text-emerald-400"
                    />

                    <div>

                        <h3 className="font-semibold text-white">
                            Edge Safety & Local Fallback
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                            Independent device-level warning logic
                        </p>

                    </div>

                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">

                    {[
                        {
                            title: "Local Risk Processing",
                            description:
                                "ESP32 evaluates radar measurements without requiring the backend.",
                        },
                        {
                            title: "Connection Loss",
                            description:
                                "Local warning logic continues when MQTT communication is unavailable.",
                        },
                        {
                            title: "Command Timeout",
                            description:
                                "Remote warning requests expire after 1.5 seconds without renewal.",
                        },
                    ].map((item) => (

                        <div
                            key={item.title}
                            className="rounded-lg border border-slate-800 bg-[#070b11] p-4"
                        >

                            <h4 className="text-sm font-semibold text-emerald-400">
                                {item.title}
                            </h4>

                            <p className="mt-2 text-xs leading-relaxed text-slate-400">
                                {item.description}
                            </p>

                        </div>

                    ))}

                </div>

            </section>

        </div>
    );
}
