import { useCallback, useEffect, useState } from "react";
import type { TransportRoute, Trip } from "@predrive/shared/types";
import { mobilePreDriveApi } from "../lib/mobile-api";

function harareDay(value: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Harare",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

function selectTrip(trips: Trip[], today: string): Trip | null {
  const inProgress = trips
    .filter((trip) => trip.status === "active" || trip.status === "attention_required")
    .sort(
      (left, right) => Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt),
    )[0];
  if (inProgress) return inProgress;

  return (
    trips
      .filter(
        (trip) =>
          trip.status === "scheduled" &&
          harareDay(new Date(trip.scheduledAt)) === today,
      )
      .sort(
        (left, right) => Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt),
      )[0] ?? null
  );
}

export function useDriverAssignment() {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [route, setRoute] = useState<TransportRoute | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!mobilePreDriveApi) {
      setTrip(null);
      setRoute(null);
      setError("The secure school connection is not configured on this build.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const request = { page: 1, pageSize: 100 };
      const [tripResult, routeResult] = await Promise.all([
        mobilePreDriveApi.transport.listTrips(request),
        mobilePreDriveApi.transport.listRoutes(request),
      ]);

      if (!tripResult.ok) throw new Error(tripResult.error.message);
      if (!routeResult.ok) throw new Error(routeResult.error.message);

      const currentTrip = selectTrip(tripResult.data.items, harareDay(new Date()));
      setTrip(currentTrip);
      setRoute(
        currentTrip
          ? (routeResult.data.items.find(
              (candidate) => candidate.id === currentTrip.routeId,
            ) ?? null)
          : null,
      );
    } catch (loadError) {
      setTrip(null);
      setRoute(null);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Your assignment could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { trip, route, loading, error, refresh };
}
