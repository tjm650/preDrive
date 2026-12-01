import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View, type AppStateStatus } from "react-native";
import type { Child, TransportRoute, Trip } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import {
  AppScreen,
  FeedbackState,
  ScreenHeading,
} from "@/components/ui";
import {
  GuardianChildDirectory,
  GuardianLiveJourneyPanel,
} from "@/components/guardian";
import {
  getGuardianChildTripEta,
  getGuardianNotificationPreferences,
  mobilePreDriveApi,
  setGuardianNotificationRadius,
  type GuardianArrivalRadius,
} from "@/src/lib/mobile-api";
import { useSupabaseConnectivity } from "@/src/hooks/use-supabase-connectivity";

type LoadState = "loading" | "ready" | "error";

export default function GuardianHomeScreen() {
  const [children, setChildren] = useState<Child[]>([]);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [activeRoute, setActiveRoute] = useState<TransportRoute | null>(null);
  const [etaMinutes, setEtaMinutes] = useState<number | null>(null);
  const [arrivalRadius, setArrivalRadius] = useState<GuardianArrivalRadius>(1000);
  const [radiusSaving, setRadiusSaving] = useState(false);
  const [radiusError, setRadiusError] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [error, setError] = useState<string | null>(null);
  const [journeyError, setJourneyError] = useState<string | null>(null);
  const connectivity = useSupabaseConnectivity();

  const loadOverview = useCallback(async () => {
    if (!mobilePreDriveApi) {
      setLoadState("error");
      setError("The secure school connection is not configured on this build.");
      setJourneyError("Journey information is unavailable until the school connection is configured.");
      return;
    }

    setLoadState("loading");
    setError(null);
    setJourneyError(null);

    try {
      // Each read uses the signed-in publishable-key client. Guardian data
      // visibility is enforced by the existing database RLS policies.
      const [childrenResult, tripsResult, routesResult] = await Promise.all([
        mobilePreDriveApi.children.list({ page: 1, pageSize: 50 }),
        mobilePreDriveApi.transport.listTrips({ page: 1, pageSize: 50 }),
        mobilePreDriveApi.transport.listRoutes({ page: 1, pageSize: 50 }),
      ]);

      if (!childrenResult.ok) {
        setLoadState("error");
        setError(
          childrenResult.error.code === "UNAUTHENTICATED"
            ? "Your secure session has expired. Sign in again."
            : childrenResult.error.code === "FORBIDDEN"
              ? "Your account does not have permission to view linked children."
              : childrenResult.error.code === "NETWORK"
                ? "The school service could not be reached. Check your connection and try again."
                : "Child records could not be loaded from the school service.",
        );
      } else {
        setChildren(childrenResult.data.items);
        setLoadState("ready");
        try {
          const preferences = await getGuardianNotificationPreferences();
          if (preferences.length > 0) setArrivalRadius(preferences[0].radiusMeters);
        } catch {
          // The child list remains usable if a preference read is temporarily unavailable.
        }
      }

      if (!tripsResult.ok || !routesResult.ok) {
        setActiveTrip(null);
        setActiveRoute(null);
        setEtaMinutes(null);
        setJourneyError("Journey information could not be loaded. Refresh to try again.");
        return;
      }

      // The trips and routes queries are intentionally left to RLS. For
      // guardians, the database exposes only journeys linked to their
      // children; the app does not send a client-supplied school/user filter.
      const currentTrip =
        tripsResult.data.items.find((trip) => trip.status === "active") ?? null;
      const currentRoute = currentTrip
        ? routesResult.data.items.find((route) => route.id === currentTrip.routeId) ?? null
        : null;

      setActiveTrip(currentTrip);
      setActiveRoute(currentRoute);
      setEtaMinutes(null);
      if (currentTrip && childrenResult.ok && childrenResult.data.items.length > 0) {
        const estimates = await Promise.all(
          childrenResult.data.items.map((child) =>
            getGuardianChildTripEta(currentTrip.id, child.id).catch(() => null),
          ),
        );
        const availableEstimates = estimates.filter(
          (value): value is number => typeof value === "number",
        );
        setEtaMinutes(
          availableEstimates.length > 0 ? Math.min(...availableEstimates) : null,
        );
      }
    } catch {
      setLoadState("error");
      setError("Child records could not be loaded. Please try again.");
      setJourneyError("Journey information could not be loaded. Please try again.");
    }
  }, []);

  const updateArrivalRadius = useCallback(
    async (radius: GuardianArrivalRadius) => {
      if (children.length === 0) return;
      const previousRadius = arrivalRadius;
      setArrivalRadius(radius);
      setRadiusSaving(true);
      setRadiusError(null);
      try {
        await Promise.all(
          children.map((child) =>
            setGuardianNotificationRadius(child.id, radius),
          ),
        );
      } catch {
        setArrivalRadius(previousRadius);
        setRadiusError("The arrival alert distance could not be saved. Try again.");
      } finally {
        setRadiusSaving(false);
      }
    },
    [arrivalRadius, children],
  );

  useEffect(() => {
    let mounted = true;
    const refresh = () => {
      if (mounted) void loadOverview();
    };

    refresh();
    const interval = setInterval(refresh, 30000);
    const subscription = AppState.addEventListener(
      "change",
      (state: AppStateStatus) => {
        if (state === "active") refresh();
      },
    );

    return () => {
      mounted = false;
      clearInterval(interval);
      subscription.remove();
    };
  }, [loadOverview]);

  const connectionMessage =
    connectivity.status === "online"
      ? "Connected to preDrive services"
      : connectivity.status === "service_unavailable"
        ? "preDrive services could not be reached"
        : connectivity.status === "not_configured"
          ? "Secure school connection is not configured"
          : "Checking connection";

  return (
    <AppScreen>
      <ScreenHeading
        eyebrow="Guardian"
        title="Your journeys"
        subtitle="Your children's school transport, in one place."
      />

      <View
        accessibilityRole="summary"
        accessibilityLiveRegion="polite"
        style={[
          styles.connection,
          connectivity.status === "online"
            ? styles.connectionOnline
            : connectivity.status === "service_unavailable"
              ? styles.connectionWarning
              : styles.connectionNeutral,
        ]}
      >
        {connectivity.status === "checking" ? (
          <ActivityIndicator size="small" color={colors.ink} />
        ) : (
          <View
            style={[
              styles.connectionDot,
              connectivity.status === "online"
                ? styles.dotOnline
                : connectivity.status === "service_unavailable"
                  ? styles.dotWarning
                  : styles.dotNeutral,
            ]}
          />
        )}
        <Text style={styles.connectionText}>{connectionMessage}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh guardian information"
          onPress={() => void loadOverview()}
          style={styles.refreshButton}
          hitSlop={8}
        >
          <Text style={styles.refresh}>Refresh</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Live journey</Text>
        {journeyError ? (
          <FeedbackState title="Journey information unavailable" description={journeyError} />
        ) : (
          <GuardianLiveJourneyPanel
            trip={activeTrip}
            route={activeRoute}
            etaMinutes={etaMinutes}
            connectivity={connectivity.status === "online" ? "online" : connectivity.status === "service_unavailable" ? "service_unavailable" : "reconnecting"}
            arrivalRadius={arrivalRadius}
            onArrivalRadiusChange={children.length > 0 ? updateArrivalRadius : undefined}
          />
        )}
        {radiusSaving ? <Text style={styles.preferenceStatus}>Saving arrival alert distance…</Text> : null}
        {radiusError ? <Text style={styles.preferenceError}>{radiusError}</Text> : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>My children</Text>
        {loadState === "loading" ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.ink} />
            <Text style={styles.loadingText}>Loading linked child profiles</Text>
          </View>
        ) : (
          <GuardianChildDirectory
            children={children}
            classGroupNames={{}}
            loading={false}
            error={loadState === "error" ? error : null}
            onRetry={() => void loadOverview()}
          />
        )}
      </View>

      <View style={styles.privacy}>
        <Text style={styles.privacyTitle}>Your family's privacy</Text>
        <Text style={styles.privacyText}>
          Bus location is shared only while a school trip is active.
        </Text>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  connection: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
  },
  connectionOnline: {
    backgroundColor: "#E8F4ED",
    borderColor: "#C9E6D4",
  },
  connectionWarning: {
    backgroundColor: "#FFF4D8",
    borderColor: "#F1D99B",
  },
  connectionNeutral: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
  },
  connectionDot: { width: 9, height: 9, borderRadius: 5 },
  dotOnline: { backgroundColor: colors.success },
  dotWarning: { backgroundColor: colors.warning },
  dotNeutral: { backgroundColor: colors.ink, opacity: 0.45 },
  connectionText: {
    flex: 1,
    color: colors.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  refreshButton: {
    minHeight: 44,
    minWidth: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 8,
  },
  refresh: { color: colors.info, fontSize: 14, fontWeight: "800" },
  section: { gap: 12 },
  preferenceStatus: { color: colors.ink, opacity: 0.65, fontSize: 13, textAlign: "center" },
  preferenceError: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  sectionTitle: { color: colors.ink, fontSize: 20, fontWeight: "800" },
  loading: {
    minHeight: 128,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 12,
  },
  loadingText: { color: colors.ink, opacity: 0.7, fontSize: 15 },
  privacy: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 5,
  },
  privacyTitle: { color: colors.ink, fontSize: 15, fontWeight: "800" },
  privacyText: { color: colors.ink, opacity: 0.72, fontSize: 14, lineHeight: 20 },
});
