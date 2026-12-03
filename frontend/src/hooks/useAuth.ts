
"use client";

import {
    useState,
    useEffect,
    useCallback,
} from "react";

import { API_URL } from "@/lib/api";

interface AuthUser {
    username: string;
}

export function useAuth() {

    const [user, setUser] =
        useState<AuthUser | null>(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState<string | null>(null);

    const [setupRequired, setSetupRequired] = useState(false);
    const [initializing, setInitializing] = useState(true);
    const authenticated = user !== null;

    const checkSession = useCallback(async () => {

        try {

            const response = await fetch(
                `${API_URL}/api/auth/session`,
                {
                    method: "GET",
                    credentials: "include",
                    cache: "no-store",
                }
            );

            if (!response.ok) {

                setUser(null);

                return false;

            }

            const result = await response.json();

            setUser({
                username: result.username,
            });

            setError(null);

            return true;

        } catch {

            setUser(null);

            return false;

        }

    }, []);

    useEffect(() => {

        async function initialize() {

            try {
                const response = await fetch(`${API_URL}/api/auth/setup`, {cache: "no-store"});
                if (!response.ok) throw new Error();
                const result = await response.json();
                setSetupRequired(result.required === true);
                await checkSession();
            } catch { setError("Unable to check setup status. Restart BLINOVA."); }
            setInitializing(false);
            setLoading(false);

        }

        void initialize();

    }, [checkSession]);

    useEffect(() => {

        if (!authenticated) return;

        const timer = setInterval(() => {

            void checkSession();

        }, 30000);

        return () => clearInterval(timer);

    }, [authenticated, checkSession]);

    async function login(
        username: string,
        password: string
    ): Promise<boolean> {

        setLoading(true);
        setError(null);

        try {

            const response = await fetch(
                `${API_URL}/api/auth/login`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        username,
                        password,
                    }),
                }
            );

            if (response.status === 401) {

                setUser(null);

                setError(
                    "Invalid username or password."
                );

                return false;

            }

            if (response.status === 429) {

                setError(
                    "Too many login attempts. Try again later."
                );

                return false;

            }

            if (!response.ok) {

                setError(
                    "Authentication service unavailable."
                );

                return false;

            }

            const result = await response.json();

            setUser({
                username: result.username,
            });

            return true;

        } catch {

            setError(
                "Unable to connect to BLINOVA backend."
            );

            return false;

        } finally {

            setLoading(false);

        }

    }

    async function register(username: string, password: string): Promise<boolean> {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`${API_URL}/api/auth/setup`, {
                method: "POST", credentials: "include",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({username, password}),
            });
            if (response.status === 409) {
                setSetupRequired(false);
                setError("Account already exists. Sign in.");
                return false;
            }
            if (!response.ok) {
                const result = await response.json();
                setError(typeof result.detail === "string" ? result.detail : "Invalid account details.");
                return false;
            }
            setSetupRequired(false);
            return true;
        } catch { setError("Unable to connect to BLINOVA backend."); return false; }
        finally { setLoading(false); }
    }

    async function logout(): Promise<boolean> {

        setError(null);

        try {

            const response = await fetch(
                `${API_URL}/api/auth/logout`,
                {
                    method: "POST",
                    credentials: "include",
                }
            );

            if (!response.ok) {

                throw new Error("Logout failed");

            }

            setUser(null);

            return true;

        } catch {

            setError(
                "Logout failed. Please try again."
            );

            return false;

        }

    }

    return {
        user,
        authenticated,
        loading,
        error,
        login,
        logout,
        checkSession,
        setupRequired,
        initializing,
        register,
    };

}
