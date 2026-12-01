import {
  SupabaseAdapter,
  type SupabaseMutationClient,
  type SupabaseReadClient,
  type SupabaseRpcClient,
} from "@predrive/shared/supabase";
import { mobileSupabase } from "./supabase/client";
import { mobileSupabaseRuntime } from "./supabase/runtime";

/**
 * The mobile app and web app use the same typed API contract and adapter.
 * The client passed here is always the signed-in user's publishable-key
 * client. Database RLS remains the authorization boundary.
 */
const dataClient = mobileSupabase as unknown as
  | (SupabaseReadClient & SupabaseRpcClient & SupabaseMutationClient)
  | null;

export const mobilePreDriveApi =
  mobileSupabase && mobileSupabaseRuntime && dataClient
    ? new SupabaseAdapter({
        runtime: mobileSupabaseRuntime,
        readClient: dataClient,
        rpcClient: dataClient,
        mutationClient: dataClient,
      })
    : null;

export type GuardianArrivalRadius = 500 | 1000 | 2000;

export interface GuardianNotificationPreference {
  childId: string;
  radiusMeters: GuardianArrivalRadius;
}

/** Reads only the signed-in guardian's rows; RLS is the visibility boundary. */
export async function getGuardianNotificationPreferences(): Promise<
  GuardianNotificationPreference[]
> {
  if (!mobileSupabase || !mobileSupabaseRuntime) {
    throw new Error("The secure school connection is not configured.");
  }

  const schoolId = mobileSupabaseRuntime.getActiveSchoolId();
  if (!schoolId) throw new Error("Sign in and select your school first.");

  const { data, error } = await mobileSupabase
    .from("guardian_children")
    .select("child_id,notification_radius_meters")
    .eq("school_id", schoolId);

  if (error) throw new Error("Guardian notification preferences could not be loaded.");

  return (data ?? []).flatMap((row) => {
    const radius = Number(row.notification_radius_meters);
    if (radius !== 500 && radius !== 1000 && radius !== 2000) return [];
    return [{ childId: String(row.child_id), radiusMeters: radius }];
  });
}

/** Persists a guardian-owned arrival radius through the audited database RPC. */
export async function setGuardianNotificationRadius(
  childId: string,
  radiusMeters: GuardianArrivalRadius,
): Promise<void> {
  if (!mobileSupabase || !mobileSupabaseRuntime) {
    throw new Error("The secure school connection is not configured.");
  }

  const schoolId = mobileSupabaseRuntime.getActiveSchoolId();
  if (!schoolId) throw new Error("Sign in and select your school first.");

  const { error } = await mobileSupabase.rpc("set_guardian_notification_radius", {
    p_school_id: schoolId,
    p_child_id: childId,
    p_radius_meters: radiusMeters,
  });

  if (error) throw new Error("The arrival alert distance could not be saved.");
}

/** Uses the server-side geospatial ETA calculation and guardian authorization. */
export async function getGuardianChildTripEta(
  tripId: string,
  childId: string,
): Promise<number | null> {
  if (!mobileSupabase || !mobileSupabaseRuntime) {
    throw new Error("The secure school connection is not configured.");
  }

  const schoolId = mobileSupabaseRuntime.getActiveSchoolId();
  if (!schoolId) throw new Error("Sign in and select your school first.");

  const { data, error } = await mobileSupabase.rpc("get_child_trip_eta", {
    p_school_id: schoolId,
    p_trip_id: tripId,
    p_child_id: childId,
  });

  if (error) throw new Error("The arrival estimate is not available yet.");
  return typeof data === "number" && Number.isFinite(data) ? data : null;
}
