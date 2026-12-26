import { Stack } from "expo-router";
import { colors } from "@predrive/shared/tokens";
import { memoryLanguageStorage, PreDriveI18nProvider } from "@predrive/shared/i18n";
import { AuthSessionProvider } from "../src/auth/session";
import { mobileAuthSessionSource } from "../src/lib/auth-session-source";
import { isDevPreviewEnabled } from "../src/config/dev-preview";

export default function RootLayout() {
  const routes = (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
        animation: "fade",
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="signin" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="access-denied" />
      <Stack.Screen name="(guardian)" />
      <Stack.Screen name="(supervisor)" />
      <Stack.Screen name="(driver)" />
      <Stack.Screen name="(teacher)" />
    </Stack>
  );

  return (
    <PreDriveI18nProvider storage={memoryLanguageStorage}>
      {isDevPreviewEnabled ? (
        routes
      ) : (
        <AuthSessionProvider source={mobileAuthSessionSource}>
          {routes}
        </AuthSessionProvider>
      )}
    </PreDriveI18nProvider>
  );
}
