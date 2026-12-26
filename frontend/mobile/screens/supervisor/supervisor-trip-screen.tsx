import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { TransportRoute, Trip } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { AppScreen } from "@/components/ui/app-screen";
import { FeedbackState } from "@/components/ui/feedback-state";
import { ScreenHeading } from "@/components/ui/screen-heading";
import { SupervisorChildAccountability } from "@/components/supervisor/supervisor-child-accountability";
import { TripControlCard } from "@/components/supervisor/trip-control-card";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";
import { loadSupervisorAssignment } from "@/src/hooks/use-supervisor-assignment";

export default function SupervisorTripScreen() {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [route, setRoute] = useState<TransportRoute | null>(null);
  const [busRegistration, setBusRegistration] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadAssignment = useCallback(async () => {
    setLoading(true);
    setError(null);
    setActionError(null);

    try {
      const assignment = await loadSupervisorAssignment();
      setTrip(assignment.trip);
      setRoute(assignment.route);
      setBusRegistration(assignment.busRegistration);
    } catch (loadError) {
      setTrip(null);
      setRoute(null);
      setBusRegistration(undefined);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Your assigned trip could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssignment();
  }, [loadAssignment]);

  const startTrip = async () => {
    if (!mobilePreDriveApi || !trip || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const result = await mobilePreDriveApi.transport.startTrip({
        tripId: trip.id,
        startedAt: new Date().toISOString(),
      });
      if (!result.ok) throw new Error(result.error.message);
      setTrip(result.data);
    } catch (startError) {
      setActionError(
        startError instanceof Error
          ? startError.message
          : "The trip could not be started.",
      );
    } finally {
      setBusy(false);
    }
  };

  const endTrip = async () => {
    if (!mobilePreDriveApi || !trip || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const result = await mobilePreDriveApi.transport.endTrip({
        tripId: trip.id,
        endedAt: new Date().toISOString(),
      });
      if (!result.ok) throw new Error(result.error.message);
      setTrip(result.data);
    } catch (endError) {
      setActionError(
        endError instanceof Error ? endError.message : "The trip could not be ended.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen contentStyle={styles.content}>
      <ScreenHeading
        eyebrow="SUPERVISOR"
        title="Trip operations"
        subtitle="Manage your assigned trip and child accountability."
      />
      {loading ? (
        <FeedbackState
          loading
          title="Loading assigned trip"
          description="Checking your supervisor profile and school trip records."
        />
      ) : error ? (
        <View>
          <FeedbackState title="Trip unavailable" description={error} />
          <Pressable
            accessibilityRole="button"
            onPress={() => void loadAssignment()}
            style={styles.retry}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <TripControlCard
            trip={trip}
            routeLabel={route?.name}
            busRegistration={busRegistration}
            onStartTrip={() => void startTrip()}
            onEndTrip={() => void endTrip()}
            busy={busy}
            actionError={actionError}
          />
          <SupervisorChildAccountability trip={trip} />
        </>
      )}
      <Text style={styles.note}>
        Boarding, absence and collector handover changes are confirmed by the school
        service. A trip with unaccounted children remains subject to server safety
        checks when it ends.
      </Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18 },
  note: { fontSize: 14, lineHeight: 20, color: colors.ink, opacity: 0.65 },
  retry: {
    alignSelf: "center",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  retryText: { color: colors.blue, fontSize: 15, fontWeight: "700" },
});
