import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import type { Child } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { AppScreen, ScreenHeading } from "@/components/ui";
import { GuardianChildDirectory } from "@/components/guardian";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";
import { useSupabaseConnectivity } from "@/src/hooks/use-supabase-connectivity";

type LoadState = "loading" | "ready" | "error";

export default function GuardianHomeScreen() {
  const [children, setChildren] = useState<Child[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [error, setError] = useState<string | null>(null);
  const connectivity = useSupabaseConnectivity();

  const loadChildren = useCallback(async () => {
    if (!mobilePreDriveApi) {
      setLoadState("error");
      setError("The secure school connection is not configured on this build.");
      return;
    }

    setLoadState("loading");
    setError(null);

    try {
      // This query uses the signed-in publishable-key client. Guardian
      // visibility is determined by database RLS, never by a client filter.
      const result = await mobilePreDriveApi.children.list({
        page: 1,
        pageSize: 50,
      });

      if (!result.ok) {
        setLoadState("error");
        setError(
          result.error.code === "UNAUTHENTICATED"
            ? "Your secure session has expired. Sign in again."
            : result.error.code === "FORBIDDEN"
              ? "Your account does not have permission to view linked children."
              : result.error.code === "NETWORK"
                ? "The school service could not be reached. Check your connection and try again."
                : "Child records are not available from the school service yet.",
        );
        return;
      }

      setChildren(result.data.items);
      setLoadState("ready");
    } catch {
      setLoadState("error");
      setError("Child records could not be loaded. Please try again.");
    }
  }, []);

  useEffect(() => {
    void loadChildren();
  }, [loadChildren]);

  const connectionMessage =
    connectivity.status === "online"
      ? "Connected to preDrive services"
      : connectivity.status === "offline"
        ? "No network connection detected"
        : connectivity.status === "service_unavailable"
          ? "preDrive services are responding with an error"
          : connectivity.status === "not_configured"
            ? "Secure school connection is not configured"
            : "Checking connection";

  return (
    <AppScreen>
      <ScreenHeading
        eyebrow="Guardian"
        title="Your journeys"
        subtitle="Your children's school transport, in one place."
      />

      <View
        accessibilityRole="summary"
        accessibilityLiveRegion="polite"
        style={[
          styles.connection,
          connectivity.status === "online"
            ? styles.connectionOnline
            : connectivity.status === "offline" ||
                connectivity.status === "service_unavailable"
              ? styles.connectionWarning
              : styles.connectionNeutral,
        ]}
      >
        {connectivity.status === "checking" ? (
          <ActivityIndicator size="small" color={colors.ink} />
        ) : (
          <View
            style={[
              styles.connectionDot,
              connectivity.status === "online"
                ? styles.dotOnline
                : connectivity.status === "offline" ||
                    connectivity.status === "service_unavailable"
                  ? styles.dotWarning
                  : styles.dotNeutral,
            ]}
          />
        )}
        <Text style={styles.connectionText}>{connectionMessage}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Check connection"
          onPress={() => void connectivity.refresh()}
          style={styles.refreshButton}
          hitSlop={8}
        >
          <Text style={styles.refresh}>Check</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>My children</Text>
        {loadState === "loading" ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.ink} />
            <Text style={styles.loadingText}>Loading linked child profiles</Text>
          </View>
        ) : (
          <GuardianChildDirectory
            children={children}
            classGroupNames={{}}
            loading={false}
            error={loadState === "error" ? error : null}
            onRetry={() => void loadChildren()}
          />
        )}
      </View>

      <View style={styles.privacy}>
        <Text style={styles.privacyTitle}>Your family's privacy</Text>
        <Text style={styles.privacyText}>
          Bus location is shared only while a school trip is active.
        </Text>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  connection: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
  },
  connectionOnline: {
    backgroundColor: "#E8F4ED",
    borderColor: "#C9E6D4",
  },
  connectionWarning: {
    backgroundColor: "#FFF4D8",
    borderColor: "#F1D99B",
  },
  connectionNeutral: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
  },
  connectionDot: { width: 9, height: 9, borderRadius: 5 },
  dotOnline: { backgroundColor: colors.success },
  dotWarning: { backgroundColor: colors.warning },
  dotNeutral: { backgroundColor: colors.ink, opacity: 0.45 },
  connectionText: {
    flex: 1,
    color: colors.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  refreshButton: {
    minHeight: 44,
    minWidth: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 8,
  },
  refresh: {
    color: colors.info,
    fontSize: 14,
    fontWeight: "800",
  },
  section: { gap: 12 },
  sectionTitle: { color: colors.ink, fontSize: 20, fontWeight: "800" },
  loading: {
    minHeight: 128,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 12,
  },
  loadingText: { color: colors.ink, opacity: 0.7, fontSize: 15 },
  privacy: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 5,
  },
  privacyTitle: { color: colors.ink, fontSize: 15, fontWeight: "800" },
  privacyText: { color: colors.ink, opacity: 0.72, fontSize: 14, lineHeight: 20 },
});
