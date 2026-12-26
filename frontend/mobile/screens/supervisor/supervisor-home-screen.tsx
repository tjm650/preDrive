import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { createPageRequest } from "@predrive/shared/api";
import type { TransportRoute, Trip } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { AppCard } from "@/components/ui/app-card";
import { FeedbackState } from "@/components/ui/feedback-state";
import { AppScreen } from "@/components/ui/app-screen";
import { ScreenHeading } from "@/components/ui/screen-heading";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";

function scheduledLabel(value: string): string {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return "Schedule unavailable";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
}

export default function SupervisorHomeScreen() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOperations = useCallback(async () => {
    setLoading(true);
    setError(null);
    if (!mobilePreDriveApi) {
      setTrips([]);
      setRoutes([]);
      setError("The secure school connection is not configured on this build.");
      setLoading(false);
      return;
    }

    try {
      const request = createPageRequest(1, 100);
      const [tripResult, routeResult] = await Promise.all([
        mobilePreDriveApi.transport.listTrips(request),
        mobilePreDriveApi.transport.listRoutes(request),
      ]);
      if (!tripResult.ok) throw new Error(tripResult.error.message);
      if (!routeResult.ok) throw new Error(routeResult.error.message);

      setTrips(tripResult.data.items);
      setRoutes(routeResult.data.items);
    } catch (loadError) {
      setTrips([]);
      setRoutes([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "School transport operations could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOperations();
  }, [loadOperations]);

  const activeCount = trips.filter((trip) => trip.status === "active").length;
  const attentionCount = trips.filter(
    (trip) => trip.status === "attention_required",
  ).length;
  const scheduledCount = trips.filter((trip) => trip.status === "scheduled").length;

  return (
    <AppScreen contentStyle={styles.content}>
      <ScreenHeading
        title="Supervisor"
        subtitle="Your school transport operations and trip status."
      />
      {loading ? (
        <FeedbackState
          loading
          title="Loading operations"
          description="Checking the trips and routes available to your school account."
        />
      ) : error ? (
        <AppCard style={styles.stateCard}>
          <Text style={styles.title}>Operations unavailable</Text>
          <Text style={styles.description}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void loadOperations()}
            style={styles.retry}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </AppCard>
      ) : (
        <>
          <View style={styles.summary}>
            <AppCard style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Active</Text>
              <Text style={styles.summaryValue}>{activeCount}</Text>
            </AppCard>
            <AppCard style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Scheduled</Text>
              <Text style={styles.summaryValue}>{scheduledCount}</Text>
            </AppCard>
            <AppCard style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Needs attention</Text>
              <Text style={styles.summaryValue}>{attentionCount}</Text>
            </AppCard>
          </View>
          <Text style={styles.sectionTitle}>School trips</Text>
          {trips.length === 0 ? (
            <AppCard style={styles.stateCard}>
              <Text style={styles.title}>No trips found</Text>
              <Text style={styles.description}>
                Scheduled school trips will appear here when available.
              </Text>
            </AppCard>
          ) : (
            trips.slice(0, 20).map((trip) => {
              const route = routes.find((candidate) => candidate.id === trip.routeId);
              return (
                <AppCard key={trip.id} style={styles.tripCard}>
                  <View style={styles.tripHeading}>
                    <View style={styles.tripCopy}>
                      <Text style={styles.title}>
                        {route?.name ?? "Route details unavailable"}
                      </Text>
                      <Text style={styles.description}>
                        {trip.direction === "to_school" ? "To school" : "From school"} ·{" "}
                        {scheduledLabel(trip.scheduledAt)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.status,
                        trip.status === "active" && styles.activeStatus,
                        trip.status === "attention_required" && styles.attentionStatus,
                      ]}
                    >
                      {trip.status.replace("_", " ")}
                    </Text>
                  </View>
                </AppCard>
              );
            })
          )}
          <Text style={styles.privacy}>
            Trip status and route names are shown from school transport records. Vehicle
            location is not displayed on this overview.
          </Text>
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  summary: { flexDirection: "row", gap: 8 },
  summaryCard: { flex: 1, padding: 12, gap: 6 },
  summaryLabel: { color: colors.ink, opacity: 0.7, fontSize: 12, fontWeight: "700" },
  summaryValue: { color: colors.ink, fontSize: 24, fontWeight: "800" },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: "800" },
  tripCard: { padding: 14, gap: 8 },
  tripHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  tripCopy: { flex: 1, gap: 4 },
  title: { color: colors.ink, fontSize: 16, fontWeight: "800" },
  description: { color: colors.ink, opacity: 0.72, fontSize: 13, lineHeight: 18 },
  status: {
    overflow: "hidden",
    borderRadius: 999,
    backgroundColor: colors.canvas,
    color: colors.ink,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  activeStatus: { backgroundColor: "#E6F4ED", color: colors.success },
  attentionStatus: { backgroundColor: "#FCEBE8", color: colors.danger },
  stateCard: { padding: 16, gap: 8 },
  retry: { minHeight: 44, justifyContent: "center" },
  retryText: { color: colors.blue, fontSize: 15, fontWeight: "700" },
  privacy: { color: colors.ink, opacity: 0.65, fontSize: 12, lineHeight: 18 },
});
