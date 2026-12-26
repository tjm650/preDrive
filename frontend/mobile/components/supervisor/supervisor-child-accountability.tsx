import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { createPageRequest, type VerifyHandoverInput } from "@predrive/shared/api";
import type {
  ApprovedCollector,
  Trip,
  TripChildManifestEntry,
} from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { AppCard } from "@/components/ui/app-card";
import { ChildManifestList } from "@/components/supervisor/child-manifest-list";
import { HandoverVerificationPanel } from "@/components/supervisor/handover-verification-panel";
import { createIdempotencyKey } from "@/src/lib/idempotency";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";

interface Props {
  trip: Trip | null;
}

export function SupervisorChildAccountability({ trip }: Props) {
  const [items, setItems] = useState<TripChildManifestEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [handoverChildId, setHandoverChildId] = useState<string | null>(null);
  const [collectors, setCollectors] = useState<ApprovedCollector[]>([]);
  const [loadingCollectors, setLoadingCollectors] = useState(false);
  const [collectorError, setCollectorError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadManifest() {
      setLoading(true);
      setError("");
      if (!trip) {
        setItems([]);
        setLoading(false);
        return;
      }
      if (!mobilePreDriveApi) {
        setItems([]);
        setError("The secure school connection is not configured on this build.");
        setLoading(false);
        return;
      }

      try {
        const result = await mobilePreDriveApi.transport.listChildManifest(
          trip.id,
          createPageRequest(1, 100),
        );
        if (!result.ok) throw new Error(result.error.message);
        if (active) setItems(result.data.items);
      } catch (loadError) {
        if (active) {
          setItems([]);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "The child manifest could not be loaded.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadManifest();
    return () => {
      active = false;
    };
  }, [trip, refreshVersion]);

  useEffect(() => {
    let active = true;
    async function loadCollectors() {
      if (!handoverChildId || !trip || trip.status !== "active" || !mobilePreDriveApi) {
        setCollectors([]);
        setCollectorError("");
        setLoadingCollectors(false);
        return;
      }
      setLoadingCollectors(true);
      setCollectorError("");
      try {
        const result =
          await mobilePreDriveApi.transport.listApprovedCollectors(handoverChildId);
        if (!result.ok) throw new Error(result.error.message);
        if (active) setCollectors(result.data);
      } catch (loadError) {
        if (active) {
          setCollectors([]);
          setCollectorError(
            loadError instanceof Error
              ? loadError.message
              : "Approved collectors could not be loaded.",
          );
        }
      } finally {
        if (active) setLoadingCollectors(false);
      }
    }

    void loadCollectors();
    return () => {
      active = false;
    };
  }, [handoverChildId, trip]);

  useEffect(() => {
    if (
      handoverChildId &&
      !items.some(
        ({ child, record }) =>
          child.id === handoverChildId && record.status === "on_board",
      )
    ) {
      setHandoverChildId(null);
    }
  }, [handoverChildId, items]);

  async function markChildStatus(
    childId: string,
    status: "on_board" | "absent",
  ): Promise<void> {
    if (!mobilePreDriveApi || !trip || trip.status !== "active") {
      throw new Error("Child status can only be recorded on an active assigned trip.");
    }
    const result = await mobilePreDriveApi.transport.recordChildStatus({
      tripId: trip.id,
      childId,
      status,
      recordedAt: new Date().toISOString(),
      idempotencyKey: createIdempotencyKey(),
    });
    if (!result.ok) throw new Error(result.error.message);
    setRefreshVersion((current) => current + 1);
  }

  async function verifyHandover(input: VerifyHandoverInput): Promise<void> {
    if (!mobilePreDriveApi || !trip || trip.status !== "active") {
      throw new Error("Handover can only be verified on an active assigned trip.");
    }
    const result = await mobilePreDriveApi.transport.verifyHandover(input);
    if (!result.ok) throw new Error(result.error.message);
    setHandoverChildId(null);
    setRefreshVersion((current) => current + 1);
  }

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <View style={styles.headingCopy}>
          <Text style={styles.heading}>Child manifest</Text>
          <Text style={styles.caption}>
            {trip
              ? "Assigned children and confirmed trip status."
              : "No assigned trip is available."}
          </Text>
        </View>
        {trip ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh child manifest"
            disabled={loading}
            onPress={() => setRefreshVersion((current) => current + 1)}
            style={styles.refresh}
          >
            <Text style={styles.refreshText}>{loading ? "Loading…" : "Refresh"}</Text>
          </Pressable>
        ) : null}
      </View>

      {!trip ? (
        <AppCard style={styles.empty}>
          <Text style={styles.heading}>No assigned trip</Text>
          <Text style={styles.caption}>
            The child manifest will appear here when a trip is assigned to your
            supervisor account.
          </Text>
        </AppCard>
      ) : null}

      {trip ? (
        <ChildManifestList
          items={items}
          loading={loading}
          error={error}
          tripActive={trip.status === "active"}
          onRetry={() => setRefreshVersion((current) => current + 1)}
          onMarkStatus={markChildStatus}
          onVerifyHandover={setHandoverChildId}
        />
      ) : null}

      {handoverChildId ? (
        <View style={styles.handover}>
          <View style={styles.handoverHeader}>
            <Text style={styles.handoverTitle}>Gate handover</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setHandoverChildId(null)}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
          <HandoverVerificationPanel
            tripId={trip?.id ?? null}
            childId={handoverChildId}
            collectors={collectors}
            loadingCollectors={loadingCollectors}
            collectorError={collectorError}
            serviceAvailable={Boolean(mobilePreDriveApi && trip?.status === "active")}
            onVerify={verifyHandover}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  empty: { padding: 18, gap: 8 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  headingCopy: { flex: 1, gap: 3 },
  heading: { fontSize: 18, fontWeight: "800", color: colors.ink },
  caption: { fontSize: 13, lineHeight: 18, color: colors.ink, opacity: 0.65 },
  refresh: { minHeight: 44, justifyContent: "center", paddingHorizontal: 10 },
  refreshText: { color: colors.blue, fontWeight: "700" },
  handover: { gap: 10 },
  handoverHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  handoverTitle: { color: colors.ink, fontSize: 17, fontWeight: "800" },
  closeButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 10 },
  closeText: { color: colors.blue, fontWeight: "700" },
});
