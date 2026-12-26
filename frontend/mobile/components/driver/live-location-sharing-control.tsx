import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import * as Location from "expo-location";
import type { Trip } from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { AppCard } from "../ui/app-card";
import { createIdempotencyKey } from "@/src/lib/idempotency";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";

interface Props {
  trip: Trip | null;
}

export function LiveLocationSharingControl({ trip }: Props) {
  const [tracking, setTracking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const watcher = useRef<Location.LocationSubscription | null>(null);
  const trackingRef = useRef(false);
  const uploading = useRef(false);
  const tripRef = useRef(trip);

  useEffect(() => {
    tripRef.current = trip;
  }, [trip]);

  const stopTracking = useCallback(() => {
    trackingRef.current = false;
    watcher.current?.remove();
    watcher.current = null;
    setTracking(false);
    setPaused(false);
  }, []);

  const recordPosition = useCallback(
    async (
      position: Location.LocationObject,
      tripId: string,
      allowBeforeStart = false,
    ): Promise<boolean> => {
      const currentTrip = tripRef.current;
      if (
        !mobilePreDriveApi ||
        currentTrip?.id !== tripId ||
        currentTrip.status !== "active" ||
        (!allowBeforeStart && !trackingRef.current) ||
        uploading.current
      ) {
        return false;
      }

      uploading.current = true;
      try {
        const { coords } = position;
        const result = await mobilePreDriveApi.transport.recordBusPosition({
          tripId,
          longitude: coords.longitude,
          latitude: coords.latitude,
          ...(coords.heading !== null &&
          Number.isFinite(coords.heading) &&
          coords.heading >= 0 &&
          coords.heading < 360
            ? { headingDegrees: coords.heading }
            : {}),
          ...(coords.speed !== null &&
          Number.isFinite(coords.speed) &&
          coords.speed >= 0 &&
          coords.speed * 3.6 <= 200
            ? { speedKph: coords.speed * 3.6 }
            : {}),
          ...(coords.accuracy !== null &&
          Number.isFinite(coords.accuracy) &&
          coords.accuracy >= 0 &&
          coords.accuracy <= 1000
            ? { accuracyMeters: coords.accuracy }
            : {}),
          recordedAt: new Date(position.timestamp).toISOString(),
          idempotencyKey: createIdempotencyKey(),
        });
        if (!result.ok) {
          setError(result.error.message);
          if (!result.error.retryable) stopTracking();
          return false;
        }
        setLastUpdated(new Date().toISOString());
        setError("");
        return true;
      } catch (locationError) {
        setError(
          locationError instanceof Error
            ? locationError.message
            : "The location update could not be confirmed.",
        );
        return false;
      } finally {
        uploading.current = false;
      }
    },
    [stopTracking],
  );

  const startTracking = useCallback(async () => {
    if (busy) return;
    const assignedTrip = tripRef.current;
    if (!assignedTrip || assignedTrip.status !== "active") {
      setError(
        "Live location sharing is available only during an active assigned trip.",
      );
      return;
    }
    if (!mobilePreDriveApi) {
      setError("The secure school connection is not configured on this build.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) {
        permission = await Location.requestForegroundPermissionsAsync();
      }
      if (!permission.granted) {
        throw new Error(
          permission.canAskAgain
            ? "Location permission is needed to share this active trip."
            : "Location access is blocked. Enable it for preDrive in your device settings to share this trip.",
        );
      }
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (
        tripRef.current?.id !== assignedTrip.id ||
        tripRef.current.status !== "active"
      ) {
        throw new Error(
          "The assigned trip is no longer active. Refresh your assignment.",
        );
      }
      const confirmed = await recordPosition(current, assignedTrip.id, true);
      if (!confirmed) return;

      trackingRef.current = true;
      const locationSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 50,
          timeInterval: 30_000,
        },
        (position) => {
          void recordPosition(position, assignedTrip.id);
        },
      );
      if (!trackingRef.current || AppState.currentState !== "active") {
        const appIsBackgrounded = AppState.currentState !== "active";
        trackingRef.current = false;
        locationSubscription.remove();
        setTracking(false);
        setPaused(appIsBackgrounded);
        return;
      }
      watcher.current = locationSubscription;
      setTracking(true);
      setPaused(false);
    } catch (startError) {
      trackingRef.current = false;
      watcher.current?.remove();
      watcher.current = null;
      setTracking(false);
      setError(
        startError instanceof Error
          ? startError.message
          : "Live location sharing could not be started.",
      );
    } finally {
      setBusy(false);
    }
  }, [busy, recordPosition]);

  useEffect(() => {
    if (trip?.status !== "active") stopTracking();
  }, [trip?.id, trip?.status, stopTracking]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active" && trackingRef.current) {
        trackingRef.current = false;
        watcher.current?.remove();
        watcher.current = null;
        setTracking(false);
        setPaused(true);
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(
    () => () => {
      trackingRef.current = false;
      watcher.current?.remove();
      watcher.current = null;
    },
    [],
  );

  const activeTrip = trip?.status === "active";
  return (
    <AppCard style={styles.card}>
      <View style={styles.header}>
        <View style={styles.copy}>
          <Text style={styles.title}>Live location sharing</Text>
          <Text style={styles.description}>
            {tracking
              ? "Sharing this device's location for the active assigned trip."
              : paused
                ? "Sharing paused when the app left the foreground. Tap resume when ready."
                : "Location is shared only after you enable it for an active assigned trip."}
          </Text>
        </View>
        <View
          style={[
            styles.indicator,
            tracking ? styles.indicatorOn : styles.indicatorOff,
          ]}
        />
      </View>
      {lastUpdated && tracking ? (
        <Text style={styles.timestamp}>
          Last confirmed update{" "}
          {new Date(lastUpdated).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      {tracking ? (
        <Pressable
          accessibilityRole="button"
          onPress={stopTracking}
          style={[styles.button, styles.stopButton]}
        >
          <Text style={[styles.buttonText, styles.stopText]}>Stop sharing</Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          disabled={!activeTrip || busy}
          onPress={() => void startTracking()}
          style={[
            styles.button,
            styles.startButton,
            (!activeTrip || busy) && styles.buttonDisabled,
          ]}
        >
          <Text style={styles.buttonText}>
            {busy ? "Starting…" : paused ? "Resume sharing" : "Enable live location"}
          </Text>
        </Pressable>
      )}
      {!activeTrip ? (
        <Text style={styles.note}>
          Tracking controls unlock only while your assigned trip is active.
        </Text>
      ) : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  copy: { flex: 1, gap: 5 },
  title: { color: colors.ink, fontSize: 18, fontWeight: "800" },
  description: { color: colors.ink, opacity: 0.72, fontSize: 14, lineHeight: 20 },
  indicator: { width: 12, height: 12, borderRadius: 6, marginTop: 5 },
  indicatorOn: { backgroundColor: colors.success },
  indicatorOff: { backgroundColor: colors.line },
  timestamp: { color: colors.ink, opacity: 0.65, fontSize: 13 },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20 },
  button: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
  },
  startButton: { backgroundColor: colors.ink, borderColor: colors.ink },
  stopButton: { backgroundColor: colors.surface, borderColor: colors.line },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: colors.surface, fontSize: 15, fontWeight: "800" },
  stopText: { color: colors.ink },
  note: { color: colors.ink, opacity: 0.65, fontSize: 13, lineHeight: 19 },
});
