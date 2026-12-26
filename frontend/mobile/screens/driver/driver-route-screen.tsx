import { AppScreen, ScreenHeading } from "@/components/ui";
import { DriverRouteOverview } from "@/components/driver";
import { useDriverAssignment } from "@/src/hooks/use-driver-assignment";
import { FeedbackState } from "@/components/ui/feedback-state";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@predrive/shared/tokens";

export default function DriverRouteScreen() {
  const assignment = useDriverAssignment();

  return (
    <AppScreen>
      <ScreenHeading
        title="Route"
        subtitle="Review your assigned route and ordered stops."
      />
      {assignment.loading ? (
        <FeedbackState
          title="Loading your route"
          description="Checking the route assigned to your account."
          loading
        />
      ) : assignment.error ? (
        <View>
          <FeedbackState title="Route unavailable" description={assignment.error} />
          <Pressable
            accessibilityRole="button"
            onPress={() => void assignment.refresh()}
            style={styles.retry}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <DriverRouteOverview route={assignment.route} trip={assignment.trip} />
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  retry: {
    alignSelf: "center",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  retryText: { color: colors.blue, fontSize: 15, fontWeight: "700" },
});
