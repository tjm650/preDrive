import { Tabs } from "expo-router";
import { Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RoleAccessGate } from "../../src/auth/role-access-gate";

const tabGlyphs: Record<string, string> = {
  index: "\u2302",
  journeys: "\u21bb",
  children: "\u25ce",
  fees: "$",
  settings: "\u2699\ufe0e",
};

export default function GuardianLayout() {
  const insets = useSafeAreaInsets();

  return (
    <RoleAccessGate requiredRole="guardian">
      <Tabs
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: "#0F2A43",
          tabBarInactiveTintColor: "#647587",
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "600",
            marginTop: 2,
          },
          tabBarIcon: ({ color, focused }) => (
            <Text
              accessible={false}
              style={{
                color,
                fontSize: route.name === "fees" ? 20 : 22,
                lineHeight: 25,
                fontWeight: focused ? "800" : "500",
              }}
            >
              {tabGlyphs[route.name] ?? "\u2022"}
            </Text>
          ),
          tabBarStyle: {
            height: 64 + insets.bottom,
            paddingTop: 7,
            paddingBottom: Math.max(insets.bottom, 8),
            borderTopColor: "#E5E1D6",
            backgroundColor: "#FFFFFF",
          },
        })}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="journeys" options={{ title: "Journeys" }} />
        <Tabs.Screen name="children" options={{ title: "Children" }} />
        <Tabs.Screen name="fees" options={{ title: "Fees" }} />
        <Tabs.Screen name="settings" options={{ title: "Settings" }} />
      </Tabs>
    </RoleAccessGate>
  );
}
