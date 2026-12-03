
"use client";

import {
    useEffect,
    useState,
} from "react";

import {
    API_URL,
    WS_URL,
} from "@/lib/api";

import type {
    SystemState,
} from "@/types/system";


type ConnectionStatus =
    | "CONNECTING"
    | "CONNECTED"
    | "DISCONNECTED";


export function useWebSocket(
    enabled: boolean = false
) {

    const [data, setData] =
        useState<SystemState | null>(null);

    const [status, setStatus] =
        useState<ConnectionStatus>(
            "DISCONNECTED"
        );

    const [error, setError] =
        useState<string | null>(null);


    useEffect(() => {

        if (!enabled) {

            setData(null);
            setStatus("DISCONNECTED");
            setError(null);

            return;

        }

        let socket: WebSocket | null = null;

        let reconnectTimer:
            ReturnType<typeof setTimeout> | null = null;

        let active = true;


        async function reconnect() {

            if (!active) return;

            try {

                const response = await fetch(
                    `${API_URL}/api/auth/session`,
                    {
                        credentials: "include",
                        cache: "no-store",
                    }
                );

                if (!active) return;

                if (response.status === 401) {

                    setData(null);

                    setStatus("DISCONNECTED");

                    setError("Session expired");

                    window.dispatchEvent(
                        new Event(
                            "blinova:unauthorized"
                        )
                    );

                    return;

                }

                if (!response.ok) {

                    throw new Error(
                        "Session check failed"
                    );

                }

                connect();

            } catch {

                if (!active) return;

                reconnectTimer = setTimeout(
                    reconnect,
                    2000
                );

            }

        }


        function connect() {

            if (!active) return;

            setStatus("CONNECTING");

            socket = new WebSocket(WS_URL);


            socket.onopen = () => {

                if (!active) return;

                setStatus("CONNECTED");

                setError(null);

            };


            socket.onmessage = (event) => {

                if (!active) return;

                try {

                    const payload: SystemState =
                        JSON.parse(event.data);

                    setData(payload);

                    setError(null);

                } catch {

                    setError(
                        "Invalid WebSocket data"
                    );

                }

            };


            socket.onerror = () => {

                if (!active) return;

                setError(
                    "WebSocket connection error"
                );

            };


            socket.onclose = () => {

                if (!active) return;

                setStatus("DISCONNECTED");

                setData(null);

                reconnectTimer = setTimeout(
                    reconnect,
                    2000
                );

            };

        }


        reconnectTimer = setTimeout(
            connect,
            0
        );


        return () => {

            active = false;

            if (reconnectTimer) {

                clearTimeout(
                    reconnectTimer
                );

            }

            if (socket) {

                socket.onopen = null;
                socket.onmessage = null;
                socket.onerror = null;
                socket.onclose = null;

                socket.close();

            }

        };

    }, [enabled]);


    return {

        data: enabled ? data : null,

        status: enabled
            ? status
            : "DISCONNECTED",

        error: enabled ? error : null,

        connected:
            enabled &&
            status === "CONNECTED",

    };

}
