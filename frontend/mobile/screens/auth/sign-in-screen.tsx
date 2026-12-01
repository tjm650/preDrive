import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import type { LanguageCode } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { AppScreen } from "@/components/ui/app-screen";
import { SignInForm } from "@/components/auth/sign-in-form";
import { getMobileAuthCopy } from "@/components/auth/auth-copy";

export default function SignInScreen() {
  const [language] = useState<LanguageCode>("en");
  const copy = getMobileAuthCopy(language);
  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.brand}>
        <Image
          source={require("../../public/pre-logo.png")}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="preDrive"
        />
      </View>
      <SignInForm copy={copy} />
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
  brand: { alignItems: "center", marginBottom: 4 },
  logo: { width: 164, height: 104 },
});