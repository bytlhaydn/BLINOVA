
"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";

import {
    User,
    LockKeyhole,
    Eye,
    EyeOff,
    ShieldCheck,
    AlertTriangle,
    LoaderCircle,
    ArrowRight,
    Radar,
    Radio,
    Database,
} from "lucide-react";

interface LoginViewProps {
    onLogin: (
        username: string,
        password: string
    ) => Promise<boolean>;

    setup?: boolean;
    loading: boolean;
    error: string | null;
}

export default function LoginView({
    onLogin,
    setup = false,
    loading,
    error,
}: LoginViewProps) {

    const [confirmation, setConfirmation] = useState("");
    const [localError, setLocalError] = useState<string | null>(null);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (loading) return;
        if (!username.trim() || !password) return;

        setLocalError(null);
        if (setup && (password.length < 12 || password !== confirmation)) {
            setLocalError("Use at least 12 characters and matching passwords.");
            return;
        }
        try {
            await onLogin(
                username.trim(),
                password
            );
        } finally {
            setPassword("");
            setConfirmation("");
        }
    }

    return (
        <main className="relative isolate grid min-h-dvh grid-rows-[auto_1fr_auto] bg-[#070b11] text-slate-200">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_40%,#102635_0%,transparent_60%)]" />
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 px-5 py-3 sm:px-10">
                <span className="text-xs font-semibold tracking-[0.22em] text-slate-300">BLINOVA <span className="text-slate-500">/ CONTROL CENTER</span></span>
            </header>
            <div className="mx-auto grid w-full max-w-6xl items-center gap-6 px-5 py-5 md:grid-cols-2 md:gap-12 md:px-10">
                <section className="flex min-w-0 flex-col items-center text-center md:border-r md:border-slate-800/70 md:pr-10">
                    <div className="relative h-[clamp(110px,28dvh,280px)] w-full max-w-[320px]">
                        <Image src="/branding/logo.png" alt="BLINOVA" fill sizes="320px" priority unoptimized className="rounded-xl object-contain" />
                    </div>
                    <h1 className="mt-4 text-xl font-semibold tracking-wide text-white sm:text-2xl">Intelligent Safety System</h1>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-400">Real-time radar monitoring, risk assessment and automated driver warnings.</p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2 text-xs text-slate-300">
                        <span className="flex items-center gap-2 rounded-md border border-slate-800 bg-[#0b1018] px-3 py-2"><Radar size={15} className="text-cyan-400" /> Radar</span>
                        <span className="flex items-center gap-2 rounded-md border border-slate-800 bg-[#0b1018] px-3 py-2"><Radio size={15} className="text-cyan-400" /> MQTT / TLS</span>
                        <span className="flex items-center gap-2 rounded-md border border-slate-800 bg-[#0b1018] px-3 py-2"><Database size={15} className="text-cyan-400" /> SQLite</span>
                    </div>
                </section>
                <section aria-label="Secure access" className="mx-auto w-full max-w-md">
                    {/* LOGIN CARD */}

                    <div className="rounded-2xl border border-slate-800 bg-[#0b1018] p-5 sm:p-7 shadow-2xl">

                        <div className="mb-5">

                            <div className="mb-3 flex items-center gap-2">

                                <ShieldCheck
                                    size={20}
                                    className="text-cyan-400"
                                />

                                <span className="text-xs font-semibold tracking-widest text-cyan-400">
                                    {setup ? "FIRST-TIME SETUP" : "AUTHORIZED ACCESS"}
                                </span>

                            </div>

                            <h2 className="text-2xl font-semibold text-white">
                                {setup ? "Create your account" : "Welcome back"}
                            </h2>

                            <p className="mt-2 text-sm text-slate-400">
                                {setup ? "Create a local administrator account." : "Sign in to access the IoT control center."}
                            </p>

                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-4"
                        >

                            {/* USERNAME */}

                            <div>

                                <label
                                    htmlFor="username"
                                    className="mb-2 block text-xs font-medium text-slate-400"
                                >
                                    Username
                                </label>

                                <div className="relative">

                                    <User
                                        size={18}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="username"
                                        type="text"
                                        value={username}
                                        onChange={(event) =>
                                            setUsername(event.target.value)
                                        }
                                        placeholder="Enter username"
                                        autoComplete="username"
                                        maxLength={128}
                                        required
                                        disabled={loading}
                                        className="w-full rounded-lg border border-slate-700 bg-[#070b11] py-3 pl-12 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-500 disabled:opacity-50"
                                    />

                                </div>

                            </div>

                            {/* PASSWORD */}

                            <div>

                                <label
                                    htmlFor="password"
                                    className="mb-2 block text-xs font-medium text-slate-400"
                                >
                                    Password
                                </label>

                                <div className="relative">

                                    <LockKeyhole
                                        size={18}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="password"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        value={password}
                                        onChange={(event) =>
                                            setPassword(event.target.value)
                                        }
                                        placeholder="Enter password"
                                        autoComplete={setup ? "new-password" : "current-password"}
                                        maxLength={256}
                                        required
                                        disabled={loading}
                                        className="w-full rounded-lg border border-slate-700 bg-[#070b11] py-3 pl-12 pr-12 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-500 disabled:opacity-50"
                                    />

                                    <button
                                        type="button"
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        onClick={() =>
                                            setShowPassword(
                                                (previous) => !previous
                                            )
                                        }
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                                    >

                                        {showPassword
                                            ? <EyeOff size={18} />
                                            : <Eye size={18} />}

                                    </button>

                                </div>

                            </div>

                            {setup && <div><label htmlFor="confirmation" className="mb-2 block text-xs text-slate-400">Confirm password</label><input id="confirmation" type="password" autoComplete="new-password" required maxLength={256} disabled={loading} value={confirmation} onChange={e => setConfirmation(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-[#070b11] p-3 text-sm text-white" /></div>}
                            {/* ERROR MESSAGE */}

                            {(localError || error) && (

                                <div
                                    role="alert"
                                    className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/5 p-3"
                                >

                                    <AlertTriangle
                                        size={18}
                                        className="shrink-0 text-red-400"
                                    />

                                    <p className="text-xs leading-relaxed text-red-400">
                                        {localError || error}
                                    </p>

                                </div>

                            )}

                            {/* SUBMIT */}

                            <button
                                type="submit"
                                disabled={
                                    loading ||
                                    !username.trim() ||
                                    !password
                                }
                                className="flex w-full items-center justify-center gap-3 rounded-lg bg-cyan-600 py-3 text-sm font-semibold text-white hover:bg-cyan-500 disabled:opacity-40"
                            >

                                {loading ? (

                                    <>
                                        <LoaderCircle
                                            size={18}
                                            className="animate-spin"
                                        />
                                        {setup ? "Creating account..." : "Authenticating..."}
                                    </>

                                ) : (

                                    <>
                                        {setup ? "Create Account" : "Sign In"}
                                        <ArrowRight size={17} />
                                    </>

                                )}

                            </button>

                        </form>

                        <div className="mt-5 border-t border-slate-800 pt-4">

                            <div className="flex items-center justify-center gap-2">

                                <ShieldCheck
                                    size={15}
                                    className="text-slate-400"
                                />

                                <p className="text-xs text-slate-400">
                                    Authorized personnel only
                                </p>

                            </div>

                        </div>

                    </div>

                </section>
            </div>
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 px-5 py-3 text-[11px] text-slate-400 sm:px-10">
                <span className="font-mono">BLINOVA V1.0</span>
            </footer>
        </main>
    );
}
