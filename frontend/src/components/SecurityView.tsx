
"use client";

import {
    ShieldCheck,
    LockKeyhole,
    KeyRound,
    Fingerprint,
    FileCheck,
    Server,
    AlertTriangle,
    CheckCircle2,
    Terminal,
    Globe,
    UserCheck,
    Cookie,
    Timer,
    ShieldAlert,
    Network,
    Radio,
} from "lucide-react";

import type { SystemState } from "@/types/system";

interface SecurityViewProps {
    data: SystemState | null;
}

export default function SecurityView({
    data,
}: SecurityViewProps) {

    const connected = !!data?.mqtt_connected;
    const secure = connected && !!data?.tls_active;
    const webSession = data !== null;

    const securityLogs = (data?.logs ?? []).filter(
        (log) =>
            [
                "SECURITY",
                "TLS",
                "ERROR",
                "DISCONNECT",
                "MQTT",
                "WEB",
            ].includes(log.type)
    );

    const controls = [
        {
            title: "TLS Encryption",
            description:
                "Encrypted MQTT communication between the backend and broker.",
            icon: LockKeyhole,
            verified: secure,
            detail: "Minimum TLS 1.2",
        },
        {
            title: "MQTT Authentication",
            description:
                "Broker access requires valid MQTT credentials.",
            icon: Fingerprint,
            verified: connected,
            detail: "Username / Password",
        },
        {
            title: "Certificate Validation",
            description:
                "Backend validates the broker certificate using a trusted CA.",
            icon: FileCheck,
            verified: secure,
            detail: "CA-based verification",
        },
        {
            title: "Server Identity Verification",
            description:
                "Backend verifies the broker identity during the TLS handshake.",
            icon: ShieldCheck,
            verified: secure,
            detail: "Hostname / IP validation",
        },
    ];

    const webControls = [
        {
            title: "Web Authentication",
            description:
                "Independent username and password verification performed by FastAPI.",
            icon: UserCheck,
            detail: "Server-side authentication",
            status: webSession ? "ACTIVE" : "UNVERIFIED",
        },
        {
            title: "Password Hashing",
            description:
                "Web passwords are stored as salted cryptographic hashes.",
            icon: KeyRound,
            detail: "PBKDF2-SHA256 / 600,000 iterations",
            status: "CONFIGURED",
        },
        {
            title: "Session Protection",
            description:
                "Random session tokens are stored in HttpOnly cookies with SameSite Strict.",
            icon: Cookie,
            detail: "48-byte random session token",
            status: "CONFIGURED",
        },
        {
            title: "API Access Protection",
            description:
                "Protected telemetry, database and log endpoints require a valid session.",
            icon: ShieldCheck,
            detail: "Unauthorized access: HTTP 401",
            status: "ENABLED",
        },
        {
            title: "WebSocket Authentication",
            description:
                "Live data connections require an authorized origin and valid session.",
            icon: Radio,
            detail: "Continuous session validation",
            status: webSession ? "ACTIVE" : "UNVERIFIED",
        },
        {
            title: "Login Rate Limiting",
            description:
                "Repeated failed authentication attempts trigger a temporary IP-based restriction.",
            icon: ShieldAlert,
            detail: "5 failed attempts / 60-second block",
            status: "CONFIGURED",
        },
        {
            title: "Session Lifetime",
            description:
                "Sessions expire automatically and are revoked when the user logs out.",
            icon: Timer,
            detail: "8-hour maximum session lifetime",
            status: "CONFIGURED",
        },
        {
            title: "Origin Restriction",
            description:
                "Browser requests and WebSocket connections are restricted to approved local origins.",
            icon: Network,
            detail: "Localhost / 127.0.0.1",
            status: "CONFIGURED",
        },
    ];

    const verifiedCount = controls.filter(
        (control) => control.verified
    ).length;

    const credentialItems = [
        {
            name: "Backend Credentials",
            location: "backend/.env",
            description: "MQTT environment variables",
        },
        {
            name: "Web Authentication",
            location: "backend/.env",
            description: "Salted PBKDF2 password hash",
        },
        {
            name: "ESP32 Credentials",
            location: "firmware/blinova_iot/secrets.h",
            description: "Separate firmware configuration",
        },
        {
            name: "Broker Password File",
            location: "broker/passwd",
            description: "Hashed MQTT passwords",
        },
        {
            name: "Trusted CA Certificate",
            location: "broker/certs/ca.crt",
            description: "Certificate trust configuration",
        },
        {
            name: "Broker Private Key",
            location: "broker/certs/server.key",
            description: "Private TLS key",
        },
        {
            name: "Web Session Tokens",
            location: "Backend process memory",
            description: "Temporary server-side sessions",
        },
    ];

    return (
        <div className="space-y-5">

            {/* SECURITY OVERVIEW */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-6">

                <div className="flex flex-wrap items-center justify-between gap-4">

                    <div className="flex items-center gap-4">

                        <div className={`rounded-xl border p-4 ${secure
                                ? "border-emerald-500/20 bg-emerald-500/10"
                                : "border-red-500/20 bg-red-500/10"
                            }`}>

                            <ShieldCheck
                                size={36}
                                className={
                                    secure
                                        ? "text-emerald-400"
                                        : "text-red-400"
                                }
                            />

                        </div>

                        <div>

                            <h3 className="text-xl font-semibold text-white">
                                IoT Security Center
                            </h3>

                            <p className="mt-1 text-sm text-slate-500">
                                Device communication, authentication and access protection
                            </p>

                        </div>

                    </div>

                    <span className={`rounded-lg border px-4 py-2 text-xs font-bold ${secure
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                            : "border-red-500/30 bg-red-500/10 text-red-400"
                        }`}>

                        {secure
                            ? "● SECURE MQTT CONNECTION"
                            : "● CONNECTION NOT VERIFIED"}

                    </span>

                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-5">

                    {[
                        {
                            label: "MQTT Authentication",
                            value: connected ? "ACCEPTED" : "UNVERIFIED",
                            active: connected,
                        },
                        {
                            label: "TLS Encryption",
                            value: secure ? "ACTIVE" : "INACTIVE",
                            active: secure,
                        },
                        {
                            label: "Certificate Check",
                            value: secure ? "VERIFIED" : "UNVERIFIED",
                            active: secure,
                        },
                        {
                            label: "Connection Controls",
                            value: `${verifiedCount} / 4`,
                            active: verifiedCount === 4,
                        },
                        {
                            label: "Web Session",
                            value: webSession ? "ACTIVE" : "UNVERIFIED",
                            active: webSession,
                        },
                    ].map((item) => (

                        <div
                            key={item.label}
                            className="rounded-lg border border-slate-800 bg-[#070b11] p-4"
                        >

                            <p className="text-xs text-slate-500">
                                {item.label}
                            </p>

                            <p className={`mt-3 font-mono text-sm font-bold ${item.active
                                    ? "text-emerald-400"
                                    : "text-red-400"
                                }`}>

                                {item.value}

                            </p>

                        </div>

                    ))}

                </div>

            </section>


            {/* MQTT SECURITY CONTROLS */}

            <div className="flex items-center gap-3 pt-2">

                <LockKeyhole
                    size={20}
                    className="text-cyan-400"
                />

                <h3 className="font-semibold text-white">
                    MQTT Transport Security
                </h3>

            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">

                {controls.map((control) => {

                    const Icon = control.icon;

                    return (

                        <section
                            key={control.title}
                            className="rounded-xl border border-slate-800 bg-[#0b1018] p-5"
                        >

                            <div className="flex items-start justify-between gap-3">

                                <Icon
                                    size={25}
                                    className="text-cyan-400"
                                />

                                <span className={`text-xs font-semibold ${control.verified
                                        ? "text-emerald-400"
                                        : "text-slate-500"
                                    }`}>

                                    {control.verified
                                        ? "● VERIFIED"
                                        : "● UNVERIFIED"}

                                </span>

                            </div>

                            <h3 className="mt-4 font-semibold text-white">
                                {control.title}
                            </h3>

                            <p className="mt-2 text-xs leading-relaxed text-slate-400">
                                {control.description}
                            </p>

                            <div className="mt-4 rounded-lg border border-slate-800 bg-[#070b11] p-3 font-mono text-xs text-cyan-400">
                                {control.detail}
                            </div>

                        </section>

                    );

                })}

            </div>


            {/* WEB AUTHENTICATION CONTROLS */}

            <div className="flex items-center gap-3 pt-2">

                <Globe
                    size={20}
                    className="text-cyan-400"
                />

                <h3 className="font-semibold text-white">
                    Web Application Security
                </h3>

            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">

                {webControls.map((control) => {

                    const Icon = control.icon;

                    return (

                        <section
                            key={control.title}
                            className="rounded-xl border border-slate-800 bg-[#0b1018] p-5"
                        >

                            <div className="flex items-start justify-between gap-3">

                                <Icon
                                    size={25}
                                    className="text-cyan-400"
                                />

                                <span className={`text-xs font-semibold ${control.status === "ACTIVE"
                                        ? "text-emerald-400"
                                        : control.status === "UNVERIFIED"
                                            ? "text-amber-400"
                                            : "text-cyan-400"
                                    }`}>

                                    ● {control.status}

                                </span>

                            </div>

                            <h3 className="mt-4 font-semibold text-white">
                                {control.title}
                            </h3>

                            <p className="mt-2 text-xs leading-relaxed text-slate-400">
                                {control.description}
                            </p>

                            <div className="mt-4 rounded-lg border border-slate-800 bg-[#070b11] p-3 font-mono text-xs text-cyan-400">
                                {control.detail}
                            </div>

                        </section>

                    );

                })}

            </div>

            <p className="text-xs text-slate-500">
                Configured controls describe the implemented security policy.
                Active connection indicators are derived from live backend data.
            </p>


            {/* SECURITY ARCHITECTURE */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <h3 className="font-semibold text-white">
                    Communication Security
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                    Transport security across the IoT architecture
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-7 lg:items-center">

                    <div className="rounded-lg border border-slate-700 bg-[#070b11] p-5 text-center">

                        <KeyRound
                            size={26}
                            className="mx-auto text-cyan-400"
                        />

                        <p className="mt-3 text-sm font-semibold text-white">
                            ESP32
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                            IoT Device
                        </p>

                    </div>

                    <div className="text-center">

                        <LockKeyhole
                            size={20}
                            className="mx-auto text-slate-400"
                        />

                        <p className="mt-2 text-xs text-slate-400">
                            MQTT / TLS
                        </p>

                        <p className="mt-1 text-[10px] text-slate-500">
                            Configured
                        </p>

                    </div>

                    <div className="rounded-lg border border-slate-700 bg-[#070b11] p-5 text-center">

                        <Server
                            size={26}
                            className="mx-auto text-cyan-400"
                        />

                        <p className="mt-3 text-sm font-semibold text-white">
                            Mosquitto
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                            Port 8883
                        </p>

                    </div>

                    <div className="text-center">

                        <LockKeyhole
                            size={20}
                            className={`mx-auto ${secure
                                    ? "text-emerald-400"
                                    : "text-slate-600"
                                }`}
                        />

                        <p className="mt-2 text-xs text-slate-400">
                            MQTT / TLS
                        </p>

                        <p className={`mt-1 text-[10px] ${secure
                                ? "text-emerald-400"
                                : "text-slate-500"
                            }`}>

                            {secure ? "ACTIVE" : "INACTIVE"}

                        </p>

                    </div>

                    <div className="rounded-lg border border-slate-700 bg-[#070b11] p-5 text-center">

                        <ShieldCheck
                            size={26}
                            className="mx-auto text-cyan-400"
                        />

                        <p className="mt-3 text-sm font-semibold text-white">
                            FastAPI
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                            Trusted Backend
                        </p>

                    </div>

                    <div className="text-center">

                        <Cookie
                            size={20}
                            className="mx-auto text-amber-400"
                        />

                        <p className="mt-2 text-xs text-slate-400">
                            HTTP / WS
                        </p>

                        <p className="mt-1 text-[10px] text-amber-400">
                            Session Protected
                        </p>

                    </div>

                    <div className="rounded-lg border border-slate-700 bg-[#070b11] p-5 text-center">

                        <Globe
                            size={26}
                            className="mx-auto text-cyan-400"
                        />

                        <p className="mt-3 text-sm font-semibold text-white">
                            Next.js
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                            Control Center
                        </p>

                    </div>

                </div>

            </section>


            {/* CREDENTIAL MANAGEMENT */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <div className="flex items-center gap-3">

                    <KeyRound
                        size={22}
                        className="text-amber-400"
                    />

                    <h3 className="font-semibold text-white">
                        Credential Management
                    </h3>

                </div>

                <div className="mt-5 space-y-3">

                    {credentialItems.map((item) => (

                        <div
                            key={item.name}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#070b11] p-4"
                        >

                            <div>

                                <p className="text-sm text-slate-200">
                                    {item.name}
                                </p>

                                <p className="mt-1 break-all font-mono text-xs text-slate-500">
                                    {item.location}
                                </p>

                            </div>

                            <span className="text-xs text-slate-400">
                                {item.description}
                            </span>

                        </div>

                    ))}

                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">

                    <CheckCircle2
                        size={16}
                        className="text-cyan-400"
                    />

                    Credential values are not displayed in this interface.

                </div>

            </section>


            {/* WEB SECURITY STATUS */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <div className="flex items-center gap-3">

                    <Globe
                        size={22}
                        className="text-cyan-400"
                    />

                    <h3 className="font-semibold text-white">
                        Web Security Configuration
                    </h3>

                </div>

                <div className="mt-5 space-y-4 text-sm">

                    {[
                        {
                            label: "Backend Network Binding",
                            value: "Localhost Only",
                            color: "text-cyan-400",
                        },
                        {
                            label: "Web User Authentication",
                            value: webSession ? "ACTIVE" : "UNVERIFIED",
                            color: webSession
                                ? "text-emerald-400"
                                : "text-amber-400",
                        },
                        {
                            label: "Password Hashing",
                            value: "PBKDF2-SHA256",
                            color: "text-cyan-400",
                        },
                        {
                            label: "Hash Iterations",
                            value: "600,000",
                            color: "text-cyan-400",
                        },
                        {
                            label: "Password Salt",
                            value: "32 Random Bytes",
                            color: "text-cyan-400",
                        },
                        {
                            label: "HttpOnly Cookie",
                            value: "Enabled",
                            color: "text-emerald-400",
                        },
                        {
                            label: "SameSite Cookie Policy",
                            value: "Strict",
                            color: "text-emerald-400",
                        },
                        {
                            label: "Secure Cookie Flag",
                            value: "Disabled for Local HTTP",
                            color: "text-amber-400",
                        },
                        {
                            label: "Session Storage",
                            value: "Server Memory",
                            color: "text-cyan-400",
                        },
                        {
                            label: "Session Lifetime",
                            value: "8 Hours",
                            color: "text-cyan-400",
                        },
                        {
                            label: "Logout Session Revocation",
                            value: "Enabled",
                            color: "text-emerald-400",
                        },
                        {
                            label: "API Access Protection",
                            value: "Enabled",
                            color: "text-emerald-400",
                        },
                        {
                            label: "WebSocket Authentication",
                            value: "Enabled",
                            color: "text-emerald-400",
                        },
                        {
                            label: "WebSocket Origin Restriction",
                            value: "Configured",
                            color: "text-cyan-400",
                        },
                        {
                            label: "Failed Login Limit",
                            value: "5 Attempts",
                            color: "text-cyan-400",
                        },
                        {
                            label: "Temporary Login Block",
                            value: "60 Seconds",
                            color: "text-cyan-400",
                        },
                        {
                            label: "Browser Transport",
                            value: "Local HTTP / WS",
                            color: "text-amber-400",
                        },
                        {
                            label: "Browser HTTPS",
                            value: "Not Configured",
                            color: "text-amber-400",
                        },
                    ].map((item) => (

                        <div
                            key={item.label}
                            className="flex flex-wrap justify-between gap-2 border-b border-slate-800/50 pb-3"
                        >

                            <span className="text-slate-400">
                                {item.label}
                            </span>

                            <span className={item.color}>
                                {item.value}
                            </span>

                        </div>

                    ))}

                </div>

                <div className="mt-5 flex items-start gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">

                    <CheckCircle2
                        size={18}
                        className="shrink-0 text-emerald-400"
                    />

                    <p className="text-xs leading-relaxed text-emerald-400">

                        Web authentication is implemented independently
                        of MQTT authentication. Protected API endpoints
                        and WebSocket connections require valid sessions.

                    </p>

                </div>

                <div className="mt-3 flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">

                    <AlertTriangle
                        size={18}
                        className="shrink-0 text-amber-400"
                    />

                    <p className="text-xs leading-relaxed text-amber-400">

                        MQTT transport uses TLS encryption.
                        The browser interface uses local HTTP and WebSocket
                        connections without transport encryption.
                        HTTPS, WSS and secure cookies are required before
                        remote or production deployment.

                    </p>

                </div>

            </section>


            {/* SECURITY EVENT LOGS */}

            <section className="rounded-xl border border-slate-800 bg-[#0b1018] p-5">

                <div className="flex items-center justify-between gap-3">

                    <div className="flex items-center gap-3">

                        <Terminal
                            size={22}
                            className="text-cyan-400"
                        />

                        <div>

                            <h3 className="font-semibold text-white">
                                Security Event Logs
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                                Actual backend connection and security events
                            </p>

                        </div>

                    </div>

                    <span className="rounded-lg border border-slate-700 bg-[#070b11] px-3 py-2 font-mono text-xs text-cyan-400">

                        {securityLogs.length} EVENTS

                    </span>

                </div>

                <div className="mt-5 h-72 overflow-auto rounded-lg border border-slate-800 bg-[#05080d] p-4 font-mono text-xs">

                    {securityLogs.length === 0 && (

                        <p className="text-slate-500">
                            No security events in the current log buffer.
                        </p>

                    )}

                    {securityLogs.map((log, index) => {

                        const message =
                            log.message.toLowerCase();

                        const failed =
                            ["ERROR", "DISCONNECT"].includes(log.type) ||
                            message.includes("failed") ||
                            message.includes("unauthorized") ||
                            message.includes("rejected") ||
                            message.includes("expired");

                        return (

                            <div
                                key={`${log.timestamp}-${index}`}
                                className="flex gap-3 border-b border-slate-900 py-3"
                            >

                                <span className="shrink-0 text-slate-600">

                                    {log.timestamp
                                        ? new Date(log.timestamp)
                                            .toLocaleTimeString("en-GB")
                                        : "--"}

                                </span>

                                <span className={`w-24 shrink-0 font-bold ${failed
                                        ? "text-red-400"
                                        : "text-emerald-400"
                                    }`}>

                                    [{log.type}]

                                </span>

                                <span className="break-all text-slate-300">
                                    {log.message}
                                </span>

                            </div>

                        );

                    })}

                </div>

            </section>

        </div>
    );

}
