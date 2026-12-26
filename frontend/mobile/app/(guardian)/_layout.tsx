import { Tabs } from "expo-router";
import {
  Circle,
  House,
  Route,
  Settings,
  Users,
  WalletCards,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@predrive/shared/tokens";
import { RoleAccessGate } from "../../src/auth/role-access-gate";

const tabIcons = {
  index: House,
  journeys: Route,
  children: Users,
  fees: WalletCards,
  settings: Settings,
} as const;

export default function GuardianLayout() {
  const insets = useSafeAreaInsets();

  return (
    <RoleAccessGate requiredRole="guardian">
      <Tabs
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.ink,
          tabBarInactiveTintColor: "#647587",
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "600",
            marginTop: 2,
          },
          tabBarIcon: ({ color, focused }) => {
            const Icon =
              tabIcons[route.name as keyof typeof tabIcons] ?? Circle;

            return (
              <Icon
                accessible={false}
                color={color}
                size={22}
                strokeWidth={focused ? 2.4 : 2}
              />
            );
          },
          tabBarStyle: {
            height: 64 + insets.bottom,
            paddingTop: 7,
            paddingBottom: Math.max(insets.bottom, 8),
            borderTopColor: colors.line,
            backgroundColor: colors.surface,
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
