
"use client";

import Image from "next/image";

import {
    LayoutDashboard,
    Activity,
    Server,
    Database,
    ShieldCheck,
    Network,
    Terminal,
    Cpu,
} from "lucide-react";

const menuItems = [
    { id: "device", label: "Device Setup", icon: Cpu },
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "telemetry", label: "Live Telemetry", icon: Activity },
    { id: "mqtt", label: "MQTT Broker", icon: Server },
    { id: "database", label: "Database", icon: Database },
    { id: "security", label: "Security", icon: ShieldCheck },
    { id: "architecture", label: "Architecture", icon: Network },
    { id: "logs", label: "System Logs", icon: Terminal },
];

interface SidebarProps {
    activePage: string;
    onPageChange: (page: string) => void;
}

export default function Sidebar({
    activePage,
    onPageChange,
}: SidebarProps) {

    return (

        <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0b1018]">

            {/* BLINOVA BRAND */}

            <div className="border-b border-slate-800 px-6 py-7">

                <div className="flex items-center gap-3">

                    <Image
                        src="/branding/symbol.png"
                        alt="BLINOVA symbol"
                        width={48}
                        height={48}
                        priority
                        unoptimized
                        className="h-12 w-12 shrink-0 rounded-lg object-contain"
                    />

                    <div>

                        <h1 className="text-xl font-bold tracking-widest text-white">
                            BLINOVA
                        </h1>

                        <p className="text-[10px] tracking-wider text-slate-500">
                            CONTROL CENTER
                        </p>

                    </div>

                </div>

            </div>

            {/* NAVIGATION */}

            <div className="px-5 pb-3 pt-7 text-[10px] font-semibold tracking-widest text-slate-500">
                MONITORING & CONTROL
            </div>

            <nav className="flex-1 space-y-1 px-3">

                {menuItems.map((item) => {

                    const Icon = item.icon;
                    const active = activePage === item.id;

                    return (

                        <button
                            key={item.id}
                            onClick={() => onPageChange(item.id)}
                            className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-colors ${active
                                    ? "border-cyan-500/20 bg-cyan-500/10 text-cyan-400"
                                    : "border-transparent text-slate-400 hover:bg-slate-800 hover:text-white"
                                }`}
                        >

                            <Icon size={18} />

                            {item.label}

                        </button>

                    );

                })}

            </nav>

            {/* FOOTER */}

            <div className="border-t border-slate-800 p-5">

                <div className="flex items-center gap-3">

                    <Cpu
                        size={20}
                        className="text-slate-500"
                    />

                    <div>

                        <p className="text-xs font-medium text-slate-300">
                            BLINOVA IoT
                        </p>

                        <p className="mt-1 text-[10px] text-slate-500">
                            Engineering Prototype v1.0
                        </p>

                    </div>

                </div>

            </div>

        </aside>

    );

}
