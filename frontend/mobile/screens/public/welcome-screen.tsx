import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "@predrive/shared/tokens";
import { AppScreen } from "@/components/ui/app-screen";
import { ActionButton } from "@/components/ui/action-button";

const workspaces = [
  { label: "Guardian workspace", route: "/(guardian)" },
  { label: "School supervisor workspace", route: "/(supervisor)" },
  { label: "Driver workspace", route: "/(driver)" },
  { label: "Teacher workspace", route: "/(teacher)" },
] as const;

export default function WelcomeScreen() {
  const router = useRouter();
  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.brand}>
        <Text style={styles.name}>preDrive</Text>
        <Text style={styles.description}>School transport safety</Text>
      </View>
      <Text style={styles.title}>Explore preDrive</Text>
      <Text style={styles.body}>
        Development preview is open. Choose a workspace to explore its features.
      </Text>
      <View style={styles.workspaces}>
        {workspaces.map(({ label, route }, index) => (
          <ActionButton
            key={route}
            label={label}
            variant={index === 0 ? "primary" : "outline"}
            onPress={() => router.push(route)}
          />
        ))}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: "center", gap: 18 },
  brand: { gap: 4, marginBottom: 28 },
  workspaces: { gap: 12, marginTop: 8 },
  name: { color: colors.ink, fontSize: 36, fontWeight: "800", letterSpacing: -1 },
  description: { color: colors.ink, opacity: 0.72, fontSize: 16 },
  title: { color: colors.ink, fontSize: 30, lineHeight: 36, fontWeight: "800" },
  body: {
    color: colors.ink,
    opacity: 0.8,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 10,
  },
});
