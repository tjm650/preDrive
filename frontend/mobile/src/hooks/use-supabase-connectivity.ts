import { useCallback, useEffect, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { mobileSupabaseConfig } from "../lib/supabase/client";

export type SupabaseConnectivity =
  | "checking"
  | "online"
  | "offline"
  | "service_unavailable"
  | "not_configured";

interface ConnectivitySnapshot {
  status: SupabaseConnectivity;
  checkedAt: number | null;
}

/**
 * Checks the configured Supabase Auth health endpoint. A failed data query
 * is never interpreted as a device-offline state. Only a network-level
 * fetch failure is classified as offline; an HTTP response proves that the
 * device reached the service, even when that service returns an error.
 */
export function useSupabaseConnectivity() {
  const [snapshot, setSnapshot] = useState<ConnectivitySnapshot>({
    status: mobileSupabaseConfig.url ? "checking" : "not_configured",
    checkedAt: null,
  });

  const check = useCallback(async () => {
    if (!mobileSupabaseConfig.url) {
      setSnapshot({ status: "not_configured", checkedAt: Date.now() });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(
        `${mobileSupabaseConfig.url.replace(/\/$/, "")}/auth/v1/health`,
        {
          method: "GET",
          headers: {
            apikey: mobileSupabaseConfig.publishableKey,
            Accept: "application/json",
          },
          signal: controller.signal,
        },
      );

      setSnapshot({
        status: response.ok ? "online" : "service_unavailable",
        checkedAt: Date.now(),
      });
    } catch (error) {
      // Abort means the health check timed out; it does not prove the phone
      // has no internet. Keep the state inconclusive/service unavailable.
      setSnapshot({
        status:
          error instanceof TypeError ? "offline" : "service_unavailable",
        checkedAt: Date.now(),
      });
    } finally {
      clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const runCheck = () => {
      if (active) void check();
    };

    runCheck();
    const interval = setInterval(runCheck, 30000);
    const subscription = AppState.addEventListener(
      "change",
      (state: AppStateStatus) => {
        if (state === "active") runCheck();
      },
    );

    return () => {
      active = false;
      clearInterval(interval);
      subscription.remove();
    };
  }, [check]);

  return { ...snapshot, refresh: check };
}
