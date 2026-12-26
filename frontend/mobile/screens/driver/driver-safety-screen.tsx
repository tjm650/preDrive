import { AppScreen, ScreenHeading } from "@/components/ui";
import { DelayReportForm, DriverSosPanel } from "@/components/driver";
import type { DelayReason } from "@predrive/shared/types";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";
import { useDriverAssignment } from "@/src/hooks/use-driver-assignment";

export default function DriverSafetyScreen() {
  const assignment = useDriverAssignment();
  const activeTripId =
    assignment.trip?.status === "active" ? assignment.trip.id : undefined;

  async function raiseSos() {
    if (!mobilePreDriveApi) {
      throw new Error("The secure school connection is not configured.");
    }

    const result = await mobilePreDriveApi.safety.raiseSos(
      activeTripId ? { tripId: activeTripId } : {},
    );
    if (!result.ok) throw new Error(result.error.message);
  }

  async function reportDelay(reason: string, details: string) {
    if (!mobilePreDriveApi || !activeTripId) {
      throw new Error("Delay reports require an active assigned trip.");
    }

    const reasons: Record<string, DelayReason> = {
      Traffic: "traffic",
      "Vehicle issue": "vehicle_issue",
      "Road closure": "road_closure",
      Weather: "weather",
      Other: "other",
    };
    const selectedReason = reasons[reason];
    if (!selectedReason) throw new Error("Choose a supported delay reason.");

    const result = await mobilePreDriveApi.transport.reportTripDelay({
      tripId: activeTripId,
      reason: selectedReason,
      ...(details.trim() ? { description: details.trim() } : {}),
    });
    if (!result.ok) throw new Error(result.error.message);
  }

  const delayDisabledReason = !mobilePreDriveApi
    ? "Delay reporting is unavailable until the secure school service is configured."
    : assignment.loading
      ? "Loading your active trip before enabling delay reports."
      : assignment.error
        ? "Your active trip could not be verified. Reload your assignment before reporting a delay."
        : "Delay reporting is available only during an active trip assigned to you.";

  return (
    <AppScreen>
      <ScreenHeading
        title="Safety"
        subtitle="Report a delay or request urgent assistance."
      />
      <DelayReportForm
        onSubmit={activeTripId ? reportDelay : undefined}
        disabledReason={delayDisabledReason}
      />
      <DriverSosPanel onRaiseSos={mobilePreDriveApi ? raiseSos : undefined} />
    </AppScreen>
  );
}
