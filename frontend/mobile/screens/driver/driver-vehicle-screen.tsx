import { AppScreen, FeedbackState, ScreenHeading } from "@/components/ui";
import { VehicleInspectionForm } from "@/components/driver";
import type { VehicleCheckItem } from "@predrive/shared/types";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";
import { useDriverAssignment } from "@/src/hooks/use-driver-assignment";

export default function DriverVehicleScreen() {
  const assignment = useDriverAssignment();
  const scheduledTrip =
    assignment.trip?.status === "scheduled" ? assignment.trip : null;

  async function submitInspection(items: VehicleCheckItem[], safeToOperate: boolean) {
    if (!mobilePreDriveApi || !scheduledTrip) {
      throw new Error("A scheduled assigned trip is required.");
    }

    const result = await mobilePreDriveApi.transport.completeVehicleCheck({
      busId: scheduledTrip.busId,
      tripId: scheduledTrip.id,
      items,
      safeToOperate,
      checkedAt: new Date().toISOString(),
    });
    if (!result.ok) throw new Error(result.error.message);
  }

  return (
    <AppScreen>
      <ScreenHeading
        title="Vehicle inspection"
        subtitle={
          assignment.route
            ? `Complete each safety check for ${assignment.route.name} before departure.`
            : "Complete each safety check before departure."
        }
      />
      {assignment.loading ? (
        <FeedbackState
          loading
          title="Loading assigned vehicle"
          description="Checking your scheduled trip and vehicle assignment."
        />
      ) : assignment.error ? (
        <FeedbackState
          title="Vehicle assignment unavailable"
          description={assignment.error}
        />
      ) : scheduledTrip ? (
        <VehicleInspectionForm
          onSubmit={submitInspection}
          disabledReason={
            mobilePreDriveApi
              ? undefined
              : "Inspection submission is unavailable until the secure school service is configured."
          }
        />
      ) : (
        <FeedbackState
          title="No scheduled vehicle assignment"
          description="A vehicle inspection can be recorded when a trip and vehicle are assigned to your account."
        />
      )}
    </AppScreen>
  );
}
