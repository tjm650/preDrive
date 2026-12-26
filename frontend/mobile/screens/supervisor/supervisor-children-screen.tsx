import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Trip } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { SupervisorChildAccountability } from "@/components/supervisor/supervisor-child-accountability";
import { AppScreen } from "@/components/ui/app-screen";
import { FeedbackState } from "@/components/ui/feedback-state";
import { ScreenHeading } from "@/components/ui/screen-heading";
import { loadSupervisorAssignment } from "@/src/hooks/use-supervisor-assignment";

export default function SupervisorChildrenScreen() {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAssignment = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const assignment = await loadSupervisorAssignment();
      setTrip(assignment.trip);
    } catch (loadError) {
      setTrip(null);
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

  return (
    <AppScreen contentStyle={styles.content}>
      <ScreenHeading
        eyebrow="SUPERVISOR"
        title="Child accountability"
        subtitle="Confirm boarding, absence and authorised collector handovers."
      />
      {loading ? (
        <FeedbackState
          loading
          title="Loading assigned trip"
          description="Checking your supervisor profile and school trip records."
        />
      ) : error ? (
        <View style={styles.state}>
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
          {!trip ? (
            <FeedbackState
              title="No upcoming trip"
              description="Your assigned child manifest appears here when a trip is scheduled or active."
            />
          ) : (
            <SupervisorChildAccountability trip={trip} />
          )}
          <Text style={styles.note}>
            Status changes are confirmed by the school service. Gate PINs are verified
            securely and are never stored in the app.
          </Text>
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18 },
  state: { gap: 6 },
  note: { fontSize: 14, lineHeight: 20, color: colors.ink, opacity: 0.65 },
  retry: {
    alignSelf: "center",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  retryText: { color: colors.blue, fontSize: 15, fontWeight: "700" },
});
