import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { LanguageCode } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { getNotificationLanguage, setNotificationLanguage } from "@/src/lib/mobile-api";

const choices: { value: LanguageCode; label: string }[] = [
  { value: "en", label: "English" },
  { value: "sn", label: "Shona" },
  { value: "nd", label: "Ndebele" },
];

export function LanguagePreferenceControl() {
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLanguage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setLanguage(await getNotificationLanguage());
      setReady(true);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Your notification language could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLanguage();
  }, [loadLanguage]);

  const saveLanguage = async (nextLanguage: LanguageCode) => {
    if (!ready || saving || nextLanguage === language) return;

    const previousLanguage = language;
    setLanguage(nextLanguage);
    setSaving(true);
    setError(null);
    try {
      await setNotificationLanguage(nextLanguage);
    } catch (saveError) {
      setLanguage(previousLanguage);
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Your notification language could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notification language</Text>
      <Text style={styles.note}>
        This sets the language for new notifications only. It does not change the app
        interface.
      </Text>
      <View style={styles.options}>
        {choices.map((choice) => {
          const selected = language === choice.value;
          return (
            <Pressable
              key={choice.value}
              accessibilityRole="radio"
              accessibilityState={{
                checked: selected,
                disabled: !ready || saving,
              }}
              disabled={!ready || saving}
              onPress={() => void saveLanguage(choice.value)}
              style={[styles.option, selected && styles.selected]}
            >
              <Text style={[styles.label, selected && styles.selectedLabel]}>
                {choice.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {loading && <Text style={styles.status}>Loading preference...</Text>}
      {saving && <Text style={styles.status}>Saving preference...</Text>}
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      {!ready && !loading && (
        <Pressable accessibilityRole="button" onPress={() => void loadLanguage()}>
          <Text style={styles.retry}>Try again</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    backgroundColor: colors.surface,
    padding: 16,
  },
  title: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  note: { color: colors.ink, opacity: 0.7, fontSize: 13, lineHeight: 19 },
  options: { flexDirection: "row", gap: 8 },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
  },
  selected: { borderColor: colors.ink, backgroundColor: colors.ink },
  label: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  selectedLabel: { color: colors.surface },
  status: { color: colors.ink, opacity: 0.7, fontSize: 13 },
  error: { color: colors.orange, fontSize: 13, lineHeight: 19 },
  retry: { color: colors.blue, fontSize: 14, fontWeight: "700" },
});
