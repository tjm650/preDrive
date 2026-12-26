import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@predrive/shared/tokens";
import { RoleAccessGate } from "../../src/auth/role-access-gate";

export default function SupervisorLayout() {
  const insets = useSafeAreaInsets();

  return (
    <RoleAccessGate requiredRole="supervisor">
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.ink,
          tabBarInactiveTintColor: "#647587",
          tabBarStyle: {
            height: 64 + insets.bottom,
            paddingTop: 8,
            paddingBottom: Math.max(insets.bottom, 8),
          },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Overview" }} />
        <Tabs.Screen name="trip" options={{ title: "Trip" }} />
        <Tabs.Screen name="children" options={{ title: "Children" }} />
        <Tabs.Screen name="safety" options={{ title: "Safety" }} />
      </Tabs>
    </RoleAccessGate>
  );
}
