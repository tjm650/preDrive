import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@predrive/shared/tokens";
import { AppScreen, ScreenHeading } from "@/components/ui";
import { TeacherClassroomOverview, TeacherSafetyGuidance } from "@/components/teacher";
import { useTeacherRegister } from "@/src/hooks/use-teacher-register";

export default function TeacherHomeScreen() {
  const { register, loading, error, reload } = useTeacherRegister();
  return (
    <AppScreen>
      <ScreenHeading
        eyebrow="TEACHER"
        title="Classroom overview"
        subtitle="Your assigned class and daily learner responsibilities."
      />
      <TeacherClassroomOverview
        classGroup={register?.classGroup ?? null}
        teacher={register?.teacher ?? null}
        activeLearnerCount={register?.entries.length}
        attendanceRecordedCount={
          register?.entries.filter((entry) => entry.status !== "not_recorded").length
        }
      />
      {loading ? (
        <Text style={styles.status}>Loading your class assignment…</Text>
      ) : null}
      {error ? (
        <View style={styles.retrySection}>
          <Text accessibilityRole="alert" style={styles.status}>
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void reload()}
            style={styles.retry}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      <TeacherSafetyGuidance />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  status: { color: colors.ink, fontSize: 14, lineHeight: 20, opacity: 0.72 },
  retrySection: { gap: 6 },
  retry: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  retryText: { color: colors.blue, fontWeight: "700" },
});
