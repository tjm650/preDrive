import { createPageRequest } from "@predrive/shared/api";
import type { TransportRoute, Trip } from "@predrive/shared/types";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";

export interface SupervisorAssignment {
  trip: Trip | null;
  route: TransportRoute | null;
  busRegistration?: string;
}

function chooseAssignedTrip(trips: Trip[], supervisorId: string): Trip | null {
  const assignedTrips = trips.filter((trip) => trip.supervisorId === supervisorId);
  const active = assignedTrips.find((trip) => trip.status === "active");
  if (active) return active;

  const attention = assignedTrips.find((trip) => trip.status === "attention_required");
  if (attention) return attention;

  const startWindow = Date.now() - 12 * 60 * 60 * 1000;
  return (
    assignedTrips
      .filter(
        (trip) =>
          trip.status === "scheduled" && Date.parse(trip.scheduledAt) >= startWindow,
      )
      .sort(
        (left, right) => Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt),
      )[0] ?? null
  );
}

export async function loadSupervisorAssignment(): Promise<SupervisorAssignment> {
  if (!mobilePreDriveApi) {
    throw new Error("The secure school connection is not configured on this build.");
  }

  const sessionResult = await mobilePreDriveApi.auth.getSession();
  if (!sessionResult.ok) throw new Error(sessionResult.error.message);
  const schoolId = sessionResult.data?.activeSchool?.id;
  const userId = sessionResult.data?.user.id;
  if (!schoolId || !userId) {
    throw new Error("Sign in and select a school to load your trip.");
  }

  const request = createPageRequest(1, 100);
  const [staffResult, tripResult, routeResult, busResult] = await Promise.all([
    mobilePreDriveApi.staff.list(request),
    mobilePreDriveApi.transport.listTrips(request),
    mobilePreDriveApi.transport.listRoutes(request),
    mobilePreDriveApi.transport.listBuses(request),
  ]);
  if (!staffResult.ok) throw new Error(staffResult.error.message);
  if (!tripResult.ok) throw new Error(tripResult.error.message);
  if (!routeResult.ok) throw new Error(routeResult.error.message);
  if (!busResult.ok) throw new Error(busResult.error.message);

  const supervisor = staffResult.data.items.find(
    (member) =>
      member.schoolId === schoolId &&
      member.userId === userId &&
      member.role === "supervisor" &&
      member.active,
  );
  if (!supervisor) {
    throw new Error("No active supervisor staff profile is linked to this account.");
  }

  const assignedTrip = chooseAssignedTrip(
    tripResult.data.items.filter((item) => item.schoolId === schoolId),
    supervisor.id,
  );
  return {
    trip: assignedTrip,
    route: assignedTrip
      ? (routeResult.data.items.find(
          (item) => item.schoolId === schoolId && item.id === assignedTrip.routeId,
        ) ?? null)
      : null,
    busRegistration: assignedTrip
      ? busResult.data.items.find(
          (item) => item.schoolId === schoolId && item.id === assignedTrip.busId,
        )?.registrationNumber
      : undefined,
  };
}
