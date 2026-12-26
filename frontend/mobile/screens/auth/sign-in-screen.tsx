import { Image, StyleSheet, Text, View } from "react-native";
import { ShieldCheck } from "lucide-react-native";
import { colors } from "@predrive/shared/tokens";
import { AppScreen } from "@/components/ui/app-screen";
import { ScreenHeading } from "@/components/ui/screen-heading";
import { SignInForm } from "@/components/auth/sign-in-form";
import { getMobileAuthCopy } from "@/components/auth/auth-copy";

export default function SignInScreen() {
  const copy = getMobileAuthCopy("en");

  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.brand}>
        <Image
          source={require("../../public/pre-logo.png")}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="preDrive"
        />
        <Text style={styles.brandDescription}>{copy.brandDescription}</Text>
      </View>
      <ScreenHeading title={copy.signInTitle} subtitle={copy.signInDescription} />
      <SignInForm copy={copy} />
      <View style={styles.privacy}>
        <ShieldCheck color={colors.blue} size={18} accessible={false} />
        <Text style={styles.privacyText}>{copy.tripPrivacy}</Text>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: "center",
    gap: 20,
    paddingTop: 32,
    paddingBottom: 32,
  },
  brand: { alignItems: "center", gap: 4, marginBottom: 4 },
  logo: { width: 164, height: 104 },
  brandDescription: {
    color: colors.ink,
    opacity: 0.72,
    fontSize: 16,
    textAlign: "center",
  },
  privacy: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 8,
  },
  privacyText: {
    flexShrink: 1,
    color: colors.ink,
    opacity: 0.72,
    fontSize: 14,
    lineHeight: 20,
  },
});
