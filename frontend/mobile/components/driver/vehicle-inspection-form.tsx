import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { VehicleCheckItem } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { ActionButton } from "../ui/action-button";

const CHECKS = [
  { key: "tyres", label: "Tyres and wheel condition" },
  { key: "brakes", label: "Brakes and steering" },
  { key: "lights", label: "Headlights, indicators and brake lights" },
  { key: "windows", label: "Windscreen, mirrors and windows" },
  { key: "doors", label: "Doors, seats and seat belts" },
  { key: "emergency", label: "First-aid kit and emergency equipment" },
  { key: "fluids", label: "Oil, coolant and visible leaks" },
  { key: "cleanliness", label: "Cabin and child area clear and clean" },
] as const;

interface Props {
  onSubmit?: (
    items: VehicleCheckItem[],
    safeToOperate: boolean,
  ) => Promise<void> | void;
  disabledReason?: string;
}

export function VehicleInspectionForm({ onSubmit, disabledReason }: Props) {
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const allChecked = CHECKS.every((item) => results[item.key] !== undefined);
  const safeToOperate = useMemo(
    () => allChecked && CHECKS.every((item) => results[item.key] === true),
    [allChecked, results],
  );
  const failedItems = CHECKS.filter((item) => results[item.key] === false);
  const notesValid = CHECKS.every((item) => {
    const note = notes[item.key]?.trim() ?? "";
    return note.length === 0 || note.length >= 2;
  });

  const submit = async () => {
    if (!onSubmit || !allChecked || !notesValid || submitting) return;
    setSubmitting(true);
    setError(null);
    setSubmitted(false);
    const items: VehicleCheckItem[] = CHECKS.map((item) => {
      const note = notes[item.key]?.trim();
      return {
        key: item.key,
        label: item.label,
        passed: results[item.key] === true,
        ...(note ? { notes: note } : {}),
      };
    });
    try {
      await onSubmit(items, safeToOperate);
      setSubmitted(true);
    } catch {
      setError(
        "The inspection could not be submitted. Your entries are still here. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Vehicle inspection</Text>
      <Text style={styles.description}>
        Check every item before the vehicle is used. Add a note to each failed item.
      </Text>
      {CHECKS.map((item) => (
        <View key={item.key} style={styles.checkRow}>
          <View style={styles.checkCopy}>
            <Text style={styles.checkTitle}>{item.label}</Text>
            <Text style={styles.checkValue}>
              {results[item.key] === undefined
                ? "Not checked"
                : results[item.key]
                  ? "Pass"
                  : "Fail"}
            </Text>
          </View>
          <View style={styles.resultActions}>
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{
                checked: results[item.key] === true,
                disabled: !onSubmit || submitting,
              }}
              disabled={!onSubmit || submitting}
              onPress={() => {
                setResults((current) => ({ ...current, [item.key]: true }));
                setSubmitted(false);
              }}
              style={[
                styles.resultButton,
                results[item.key] === true && styles.passSelected,
              ]}
            >
              <Text
                style={[
                  styles.resultText,
                  results[item.key] === true && styles.selectedText,
                ]}
              >
                Pass
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{
                checked: results[item.key] === false,
                disabled: !onSubmit || submitting,
              }}
              disabled={!onSubmit || submitting}
              onPress={() => {
                setResults((current) => ({ ...current, [item.key]: false }));
                setSubmitted(false);
              }}
              style={[
                styles.resultButton,
                results[item.key] === false && styles.failSelected,
              ]}
            >
              <Text
                style={[
                  styles.resultText,
                  results[item.key] === false && styles.selectedText,
                ]}
              >
                Fail
              </Text>
            </Pressable>
          </View>
          {results[item.key] === false ? (
            <TextInput
              accessibilityLabel={`Notes for ${item.label}`}
              value={notes[item.key] ?? ""}
              onChangeText={(value) => {
                setNotes((current) => ({ ...current, [item.key]: value }));
                setSubmitted(false);
              }}
              maxLength={500}
              placeholder="Note about this failed check (optional)"
              placeholderTextColor="#647587"
              style={styles.noteInput}
            />
          ) : null}
          {results[item.key] === false &&
          (notes[item.key]?.trim().length ?? 0) === 1 ? (
            <Text style={styles.notice}>
              Enter at least two characters or leave the note blank.
            </Text>
          ) : null}
        </View>
      ))}
      {!allChecked ? (
        <Text style={styles.notice}>
          Complete every check to submit this inspection.
        </Text>
      ) : null}
      {failedItems.length > 0 ? (
        <Text style={styles.dangerText}>
          Vehicle not cleared: {failedItems.map((item) => item.label).join(", ")}. Do
          not begin the trip until the issue is resolved and a new inspection is
          recorded.
        </Text>
      ) : null}
      {disabledReason ? <Text style={styles.notice}>{disabledReason}</Text> : null}
      {error ? (
        <Text accessibilityRole="alert" style={styles.dangerText}>
          {error}
        </Text>
      ) : null}
      {submitted ? (
        <Text accessibilityRole="alert" style={styles.success}>
          Inspection recorded by the school service.
          {safeToOperate ? "" : " The vehicle has been flagged for maintenance review."}
        </Text>
      ) : null}
      {onSubmit ? (
        <ActionButton
          label="Submit inspection"
          onPress={submit}
          disabled={!allChecked || !notesValid || submitting}
          loading={submitting}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  sectionTitle: { color: colors.ink, fontSize: 20, fontWeight: "800" },
  description: { color: colors.ink, opacity: 0.75, fontSize: 16, lineHeight: 22 },
  checkRow: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingVertical: 10,
    gap: 8,
  },
  checkCopy: { gap: 3 },
  checkTitle: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  checkValue: { color: colors.ink, opacity: 0.7, fontSize: 14 },
  resultActions: { flexDirection: "row", gap: 8 },
  resultButton: {
    minWidth: 76,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  resultText: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  passSelected: { backgroundColor: colors.success, borderColor: colors.success },
  failSelected: { backgroundColor: colors.danger, borderColor: colors.danger },
  selectedText: { color: colors.surface },
  noteInput: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 12,
    color: colors.ink,
    fontSize: 14,
  },
  notice: { color: colors.info, fontSize: 14, lineHeight: 20 },
  dangerText: { color: colors.danger, fontSize: 14, lineHeight: 20, fontWeight: "600" },
  success: { color: colors.success, fontSize: 14, lineHeight: 20 },
});
