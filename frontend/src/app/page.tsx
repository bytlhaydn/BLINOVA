
"use client";

import {
  useState,
  useEffect,
} from "react";

import {
  Radar,
  LoaderCircle,
  ShieldCheck,
  LogOut,
  UserCircle,
  AlertTriangle,
} from "lucide-react";

import DeviceSetup from "@/components/DeviceSetup";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import Overview from "@/components/Overview";
import TelemetryChart from "@/components/TelemetryChart";
import MqttMonitor from "@/components/MqttMonitor";
import DatabaseView from "@/components/DatabaseView";
import SecurityView from "@/components/SecurityView";
import ArchitectureView from "@/components/ArchitectureView";
import SystemLogs from "@/components/SystemLogs";
import LoginView from "@/components/LoginView";

import {
  useWebSocket,
} from "@/hooks/useWebSocket";

import {
  useAuth,
} from "@/hooks/useAuth";


const pageTitles: Record<string, string> = {

  overview: "System Overview",
  device: "Device Setup",

  telemetry: "Live Telemetry",

  mqtt: "MQTT Monitor",

  database: "Database Management",

  security: "Security Center",

  architecture: "System Architecture",

  logs: "System Logs",

};


export default function Home() {

  const [activePage, setActivePage] =
    useState("device");

  const [loggingOut, setLoggingOut] =
    useState(false);


  // AUTHENTICATION

  const {
    user,
    authenticated,
    loading,
    error: authError,
    login,
    logout,
    checkSession,
    setupRequired,
    initializing,
    register,
  } = useAuth();


  // AUTHENTICATED WEBSOCKET

  const {
    data,
    connected,
    status,
    error: connectionError,
  } = useWebSocket(authenticated);


  // SESSION EXPIRATION HANDLER

  useEffect(() => {

    function handleUnauthorized() {

      void checkSession();

    }

    window.addEventListener(
      "blinova:unauthorized",
      handleUnauthorized
    );

    return () => {

      window.removeEventListener(
        "blinova:unauthorized",
        handleUnauthorized
      );

    };

  }, [checkSession]);


  // LOGOUT

  async function handleLogout() {

    if (loggingOut) return;

    setLoggingOut(true);

    try {

      const success = await logout();

      if (success) {

        setActivePage("device");

      }

    } finally {

      setLoggingOut(false);

    }

  }


  // DASHBOARD PAGE ROUTER

  function renderPage() {

    switch (activePage) {

      case "device":
        return <DeviceSetup data={data} />;
      case "overview":
        return <Overview data={data} />;

      case "telemetry":
        return <TelemetryChart data={data} />;

      case "mqtt":
        return <MqttMonitor data={data} />;

      case "database":
        return <DatabaseView />;

      case "security":
        return <SecurityView data={data} />;

      case "architecture":
        return <ArchitectureView data={data} />;

      case "logs":
        return <SystemLogs data={data} />;

      default:
        return <Overview data={data} />;

    }

  }


  // AUTHENTICATION LOADING SCREEN

  if (initializing && !authenticated) {

    return (

      <div className="flex min-h-screen items-center justify-center bg-[#070b11]">

        <div className="text-center">

          <Radar
            size={58}
            className="mx-auto mb-6 text-cyan-400"
          />

          <h1 className="text-3xl font-bold tracking-[0.25em] text-white">
            BLINOVA
          </h1>

          <p className="mt-3 text-xs tracking-widest text-slate-500">
            CONTROL CENTER
          </p>

          <div className="mt-8 flex items-center justify-center gap-3">

            <LoaderCircle
              size={18}
              className="animate-spin text-cyan-400"
            />

            <span className="text-sm text-slate-400">
              Verifying access...
            </span>

          </div>

        </div>

      </div>

    );

  }


  // LOGIN SCREEN

  if (!authenticated) {

    return (

      <LoginView
        key={setupRequired ? "setup" : "login"}
        setup={setupRequired}
        onLogin={setupRequired ? register : login}
        loading={loading}
        error={authError}
      />

    );

  }


  // AUTHENTICATED CONTROL CENTER

  return (

    <div className="flex min-h-screen items-start bg-[#070b11] text-slate-200">

      <Sidebar
        activePage={activePage}
        onPageChange={setActivePage}
      />

      <main className="min-h-screen min-w-0 flex-1">

        {/* USER SESSION BAR */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#0b1018] px-6 py-3">

          <div className="flex items-center gap-2">

            <ShieldCheck
              size={16}
              className="text-emerald-400"
            />

            <span className="text-xs font-medium text-emerald-400">
              Authenticated Session
            </span>

          </div>

          <div className="flex items-center gap-4">

            <div className="flex items-center gap-2">

              <UserCircle
                size={19}
                className="text-slate-400"
              />

              <span className="text-sm text-slate-300">
                {user?.username}
              </span>

            </div>

            <div className="h-5 w-px bg-slate-700" />

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:border-red-500/30 hover:bg-red-500/5 hover:text-red-400 disabled:opacity-50"
            >

              {loggingOut ? (

                <LoaderCircle
                  size={15}
                  className="animate-spin"
                />

              ) : (

                <LogOut size={15} />

              )}

              {loggingOut
                ? "Signing out..."
                : "Logout"}

            </button>

          </div>

        </div>


        {/* EXISTING SYSTEM HEADER */}

        <Header
          data={data}
          connected={connected}
          title={
            pageTitles[activePage] ??
            "System Overview"
          }
        />


        {/* MAIN CONTENT */}

        <div className="p-6">

          {/* AUTHENTICATION ERROR */}

          {authError && (

            <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4">

              <AlertTriangle
                size={18}
                className="text-red-400"
              />

              <p className="text-sm text-red-400">
                {authError}
              </p>

            </div>

          )}


          {/* CONNECTION WARNING */}

          {!connected && (

            <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

              <p className="text-sm font-semibold text-amber-400">

                {status === "CONNECTING"
                  ? "Connecting to BLINOVA backend..."
                  : "Backend connection unavailable"}

              </p>

              <p className="mt-1 text-xs text-slate-400">

                {connectionError ||
                  "Waiting for the WebSocket connection."}

              </p>

              <p className="mt-2 text-xs text-slate-500">
                Automatic reconnection is enabled.
              </p>

            </div>

          )}


          {/* ACTIVE DASHBOARD PAGE */}

          {renderPage()}


          {/* FOOTER */}

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 py-5 text-xs text-slate-600">

            <span>
              BLINOVA Control Center v1.0
            </span>

            <span>
              IoT Engineering Prototype
            </span>

            <span>
              Istanbul University · CMPE4638
            </span>

          </footer>

        </div>

      </main>

    </div>

  );

}
