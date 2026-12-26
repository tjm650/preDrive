import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@predrive/shared/tokens";
import { RoleAccessGate } from "../../src/auth/role-access-gate";

export default function DriverLayout() {
  const insets = useSafeAreaInsets();

  return (
    <RoleAccessGate requiredRole="driver">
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
        <Tabs.Screen name="route" options={{ title: "Route" }} />
        <Tabs.Screen name="vehicle" options={{ title: "Vehicle" }} />
        <Tabs.Screen name="safety" options={{ title: "Safety" }} />
      </Tabs>
    </RoleAccessGate>
  );
}
