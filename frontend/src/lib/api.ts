
import type {
    SystemState,
    SystemInfo,
    SystemLog,
    DatabaseInfo,
    HistoryRecord,
} from "@/types/system";


const HOST =
    typeof window !== "undefined"
        ? window.location.hostname
        : "127.0.0.1";


export const API_URL =
    process.env.NEXT_PUBLIC_API_URL ||
    `http://${HOST}:8000`;


export const WS_URL =
    process.env.NEXT_PUBLIC_WS_URL ||
    `ws://${HOST}:8000/ws`;


async function request<T>(
    endpoint: string
): Promise<T> {

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            method: "GET",
            credentials: "include",
            cache: "no-store",
        }
    );

    if (response.status === 401) {

        if (typeof window !== "undefined") {

            window.dispatchEvent(
                new Event("blinova:unauthorized")
            );

        }

        throw new Error(
            "Authentication required"
        );

    }

    if (!response.ok) {

        throw new Error(
            `API Error: ${response.status}`
        );

    }

    return response.json() as Promise<T>;

}


export const api = {

    getLive: () =>
        request<SystemState>("/api/live"),

    getSystem: () =>
        request<SystemInfo>("/api/system"),

    getDatabase: () =>
        request<DatabaseInfo>("/api/database"),

    getHistory: (limit = 100) =>
        request<HistoryRecord[]>(
            `/api/history?limit=${limit}`
        ),

    getLogs: (limit = 100) =>
        request<SystemLog[]>(
            `/api/logs?limit=${limit}`
        ),

    getBrokerLogs: (limit = 100) =>
        request<SystemLog[]>(
            `/api/broker/logs?limit=${limit}`
        ),

};
