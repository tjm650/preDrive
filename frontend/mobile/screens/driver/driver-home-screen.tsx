import { AppScreen, ScreenHeading } from "@/components/ui";
import { DriverRouteOverview, LiveLocationSharingControl } from "@/components/driver";
import { useDriverAssignment } from "@/src/hooks/use-driver-assignment";
import { FeedbackState } from "@/components/ui/feedback-state";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@predrive/shared/tokens";

export default function DriverHomeScreen() {
  const assignment = useDriverAssignment();

  return (
    <AppScreen>
      <ScreenHeading
        eyebrow="Driver workspace"
        title="Today's assignment"
        subtitle="Your assigned vehicle, route and trip status."
      />
      {assignment.loading ? (
        <FeedbackState
          title="Loading your assignment"
          description="Checking the trips and routes assigned to your account."
          loading
        />
      ) : assignment.error ? (
        <View>
          <FeedbackState
            title="Assignment unavailable"
            description={assignment.error}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => void assignment.refresh()}
            style={styles.retry}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <DriverRouteOverview route={assignment.route} trip={assignment.trip} />
          <LiveLocationSharingControl trip={assignment.trip} />
        </>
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
