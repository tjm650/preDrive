import { StyleSheet, Text, View } from "react-native";
import { colors } from "@predrive/shared/tokens";
import { AppScreen } from "@/components/ui/app-screen";
import { ScreenHeading } from "@/components/ui/screen-heading";
import { PasswordResetForm } from "@/components/auth/password-reset-form";
import { getMobileAuthCopy } from "@/components/auth/auth-copy";

export default function ForgotPasswordScreen() {
  const copy = getMobileAuthCopy("en");
  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.brand}>
        <Text style={styles.brandName}>preDrive</Text>
        <Text style={styles.brandDescription}>{copy.brandDescription}</Text>
      </View>
      <ScreenHeading title={copy.resetTitle} subtitle={copy.resetDescription} />
      <PasswordResetForm copy={copy} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: "center",
    gap: 24,
    paddingTop: 36,
    paddingBottom: 36,
  },
  brand: { gap: 4 },
  brandName: { color: colors.ink, fontSize: 32, fontWeight: "800", letterSpacing: -1 },
  brandDescription: { color: colors.ink, opacity: 0.72, fontSize: 16 },
});
