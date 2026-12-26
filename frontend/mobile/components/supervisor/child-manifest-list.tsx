import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { ChildTripStatus, TripChildManifestEntry } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { ActionButton } from "../ui/action-button";
import { AppCard } from "../ui/app-card";
import { FeedbackState } from "../ui/feedback-state";

interface Props {
  items: TripChildManifestEntry[];
  loading?: boolean;
  error?: string | null;
  tripActive?: boolean;
  onRetry?: () => void;
  onMarkStatus?: (childId: string, status: "on_board" | "absent") => Promise<void>;
  onVerifyHandover?: (childId: string) => void;
}

const statusLabels: Record<ChildTripStatus, string> = {
  pending: "Awaiting boarding",
  on_board: "On board",
  absent: "Absent",
  handed_over: "Handed over",
};

export function ChildManifestList({
  items,
  loading = false,
  error,
  tripActive = false,
  onRetry,
  onMarkStatus,
  onVerifyHandover,
}: Props) {
  const [savingChildId, setSavingChildId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  async function markStatus(childId: string, status: "on_board" | "absent") {
    if (!onMarkStatus || savingChildId) return;
    setSavingChildId(childId);
    setActionError("");
    try {
      await onMarkStatus(childId, status);
    } catch (saveError) {
      setActionError(
        saveError instanceof Error
          ? saveError.message
          : "The child status could not be confirmed. Refresh and try again.",
      );
    } finally {
      setSavingChildId(null);
    }
  }

  if (loading) {
    return (
      <FeedbackState
        loading
        title="Loading child manifest"
        description="Retrieving the school-confirmed child list for this trip."
      />
    );
  }

  if (error) {
    return (
      <AppCard style={styles.stateCard}>
        <Text style={styles.title}>Manifest unavailable</Text>
        <Text style={styles.description}>{error}</Text>
        {onRetry ? (
          <ActionButton label="Refresh manifest" variant="outline" onPress={onRetry} />
        ) : null}
      </AppCard>
    );
  }

  if (items.length === 0) {
    return (
      <AppCard style={styles.stateCard}>
        <Text style={styles.title}>No children on this trip</Text>
        <Text style={styles.description}>
          The school has not assigned children to this trip.
        </Text>
      </AppCard>
    );
  }

  return (
    <View style={styles.list}>
      {actionError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {actionError}
        </Text>
      ) : null}
      {items.map(({ child, record }) => {
        const saving = savingChildId === child.id;
        return (
          <AppCard key={record.id} style={styles.card}>
            <View style={styles.row}>
              <View style={styles.child}>
                <Text style={styles.name}>
                  {child.firstName} {child.lastName}
                </Text>
                <Text style={styles.classLabel}>
                  {child.classGroupName ?? "Assigned learner"}
                </Text>
              </View>
              <View
                style={[
                  styles.status,
                  record.status === "handed_over" || record.status === "absent"
                    ? styles.confirmed
                    : record.status === "on_board"
                      ? styles.onBoard
                      : styles.pending,
                ]}
              >
                <Text style={styles.statusText}>{statusLabels[record.status]}</Text>
              </View>
            </View>
            {record.recordedAt ? (
              <Text style={styles.timestamp}>
                Updated{" "}
                {new Date(record.recordedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            ) : null}
            {record.status === "pending" && tripActive && onMarkStatus ? (
              <View style={styles.actions}>
                <ActionButton
                  label="Record boarding"
                  onPress={() => void markStatus(child.id, "on_board")}
                  loading={saving}
                  disabled={Boolean(savingChildId && !saving)}
                />
                <ActionButton
                  label="Mark absent"
                  variant="outline"
                  onPress={() => void markStatus(child.id, "absent")}
                  loading={saving}
                  disabled={Boolean(savingChildId && !saving)}
                />
              </View>
            ) : null}
            {record.status === "on_board" && tripActive && onVerifyHandover ? (
              <ActionButton
                label="Verify gate handover"
                variant="secondary"
                onPress={() => onVerifyHandover(child.id)}
              />
            ) : null}
            {!tripActive && record.status === "pending" ? (
              <Text style={styles.note}>
                Boarding and absence can be recorded when the assigned trip is active.
              </Text>
            ) : null}
          </AppCard>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  stateCard: { padding: 18, gap: 10 },
  card: { padding: 15, gap: 12 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  child: { flex: 1, gap: 3 },
  title: { fontSize: 17, fontWeight: "800", color: colors.ink },
  description: { fontSize: 14, lineHeight: 20, color: colors.ink, opacity: 0.72 },
  name: { fontSize: 16, fontWeight: "800", color: colors.ink },
  classLabel: { fontSize: 13, color: colors.ink, opacity: 0.6 },
  status: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  pending: { backgroundColor: "#FFF3D7" },
  onBoard: { backgroundColor: "#E6F2FA" },
  confirmed: { backgroundColor: "#E6F4ED" },
  statusText: { fontSize: 12, fontWeight: "700", color: colors.ink },
  timestamp: { fontSize: 12, color: colors.ink, opacity: 0.6 },
  actions: { gap: 8 },
  note: { fontSize: 13, lineHeight: 18, color: colors.ink, opacity: 0.68 },
  error: { fontSize: 14, lineHeight: 20, color: colors.danger },
});
