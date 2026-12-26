import { useCallback, useEffect, useState } from "react";
import { Text } from "react-native";
import type { Trip } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { AppScreen, ScreenHeading } from "@/components/ui";
import { GuardianJourneyList } from "@/components/guardian";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";

interface GuardianJourney {
  trip: Trip;
  routeName: string;
  busRegistration: string;
}

export default function GuardianJourneysScreen() {
  const [journeys, setJourneys] = useState<GuardianJourney[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadJourneys = useCallback(async () => {
    setLoading(true);
    setError("");
    if (!mobilePreDriveApi) {
      setJourneys([]);
      setError("The secure school connection is not configured on this build.");
      setLoading(false);
      return;
    }

    try {
      const request = { page: 1, pageSize: 100 };
      const [tripResult, routeResult, busResult] = await Promise.all([
        mobilePreDriveApi.transport.listTrips(request),
        mobilePreDriveApi.transport.listRoutes(request),
        mobilePreDriveApi.transport.listBuses(request),
      ]);
      if (!tripResult.ok) throw new Error(tripResult.error.message);
      if (!routeResult.ok) throw new Error(routeResult.error.message);
      if (!busResult.ok) throw new Error(busResult.error.message);

      const routes = new Map(
        routeResult.data.items.map((route) => [route.id, route.name]),
      );
      const buses = new Map(
        busResult.data.items.map((bus) => [bus.id, bus.registrationNumber]),
      );
      setJourneys(
        tripResult.data.items
          .map((trip) => ({
            trip,
            routeName: routes.get(trip.routeId) ?? "Route details unavailable",
            busRegistration: buses.get(trip.busId) ?? "Vehicle details unavailable",
          }))
          .sort(
            (left, right) =>
              Date.parse(right.trip.scheduledAt) - Date.parse(left.trip.scheduledAt),
          ),
      );
    } catch (loadError) {
      setJourneys([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Journey records could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadJourneys();
  }, [loadJourneys]);

  return (
    <AppScreen>
      <ScreenHeading
        title="Journey updates"
        subtitle="Review school transport journeys shared with your guardian account."
      />
      <GuardianJourneyList
        journeys={journeys}
        loading={loading}
        error={error || null}
        onRetry={() => void loadJourneys()}
      />
      <Text style={{ color: colors.ink, fontSize: 13, lineHeight: 19, opacity: 0.65 }}>
        The school service controls which trips are visible to your account. Past
        journey history appears when the school enables that access.
      </Text>
    </AppScreen>
  );
}
