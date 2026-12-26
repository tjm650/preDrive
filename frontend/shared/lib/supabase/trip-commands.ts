import type { ApiResult } from "../api/types";
import type {
  ChildStatusInput,
  CompleteVehicleCheckInput,
  EndTripInput,
  ReportTripDelayInput,
  RecordBusPositionInput,
  StartTripInput,
  VerifyHandoverInput,
} from "../api/inputs";
import type { Trip } from "../../types";
import type { DatabaseRow } from "./mappers";
import { mapTrip } from "./mappers";
import { toSupabaseApiError, type SupabaseErrorLike } from "./errors";

export interface SupabaseRpcResult<T> {
  data: T | null;
  error: SupabaseErrorLike | null;
}

export interface SupabaseRpcClient {
  rpc<T = unknown>(
    functionName: string,
    args: Record<string, unknown>,
  ): PromiseLike<SupabaseRpcResult<T>>;
}

function invalid(message: string): ApiResult<never> {
  return {
    ok: false,
    error: { code: "VALIDATION", message, retryable: false },
  };
}

function mapTripResult(row: unknown): ApiResult<Trip> {
  if (typeof row !== "object" || row === null || Array.isArray(row)) {
    return {
      ok: false,
      error: {
        code: "UNAVAILABLE",
        message: "The trip could not be loaded. Please try again.",
        retryable: true,
      },
    };
  }

  try {
    return { ok: true, data: mapTrip(row as DatabaseRow) };
  } catch {
    return {
      ok: false,
      error: {
        code: "UNAVAILABLE",
        message: "The trip could not be loaded. Please try again.",
        retryable: true,
      },
    };
  }
}

/**
 * Transactional operations backed by existing, schema-verified RPCs.
 * School scope comes from the active authenticated session and the RPC
 * re-checks membership/RLS. This adapter never accepts a school ID from UI.
 */
export class SupabaseTripCommandAdapter {
  constructor(
    private readonly client: SupabaseRpcClient,
    private readonly getActiveSchoolId: () => string | null,
  ) {}

  async startTrip(input: StartTripInput): Promise<ApiResult<Trip>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId)
      return invalid("Sign in and select a school before starting a trip.");
    if (!input.tripId.trim() || !Number.isFinite(Date.parse(input.startedAt))) {
      return invalid("A valid trip and start time are required.");
    }

    try {
      const { data, error } = await this.client.rpc<DatabaseRow>("start_trip", {
        p_school_id: schoolId,
        p_trip_id: input.tripId?.trim() || null,
        p_started_at: input.startedAt,
      });
      if (error) return { ok: false, error: toSupabaseApiError(error) };
      return mapTripResult(data);
    } catch (error) {
      return { ok: false, error: toSupabaseApiError(error) };
    }
  }

  async endTrip(input: EndTripInput): Promise<ApiResult<Trip>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId) return invalid("Sign in and select a school before ending a trip.");
    if (!input.tripId.trim() || !Number.isFinite(Date.parse(input.endedAt))) {
      return invalid("A valid trip and end time are required.");
    }

    try {
      const { data, error } = await this.client.rpc<DatabaseRow>("end_trip", {
        p_school_id: schoolId,
        p_trip_id: input.tripId.trim(),
        p_ended_at: input.endedAt,
      });
      if (error) return { ok: false, error: toSupabaseApiError(error) };
      return mapTripResult(data);
    } catch (error) {
      return { ok: false, error: toSupabaseApiError(error) };
    }
  }

  async reportTripDelay(input: ReportTripDelayInput): Promise<ApiResult<void>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId)
      return invalid("Sign in and select a school before reporting a delay.");
    if (!input.tripId.trim()) return invalid("A valid active trip is required.");

    const reasons = [
      "traffic",
      "vehicle_issue",
      "road_closure",
      "weather",
      "other",
    ] as const;
    if (!reasons.includes(input.reason)) {
      return invalid("Choose a supported reason for the delay.");
    }

    const description = input.description?.trim();
    if (
      description !== undefined &&
      (description.length < 2 || description.length > 1000)
    ) {
      return invalid("Delay details must be between 2 and 1000 characters.");
    }
    if (
      input.estimatedDelayMinutes !== undefined &&
      (!Number.isInteger(input.estimatedDelayMinutes) ||
        input.estimatedDelayMinutes < 1 ||
        input.estimatedDelayMinutes > 720)
    ) {
      return invalid("Estimated delay must be between 1 and 720 minutes.");
    }

    try {
      const { data, error } = await this.client.rpc<string>("report_trip_delay", {
        p_school_id: schoolId,
        p_trip_id: input.tripId.trim(),
        p_reason: input.reason,
        ...(description ? { p_description: description } : {}),
        ...(input.estimatedDelayMinutes !== undefined
          ? { p_estimated_delay_minutes: input.estimatedDelayMinutes }
          : {}),
      });
      if (error) return { ok: false, error: toSupabaseApiError(error) };
      if (typeof data !== "string" || !data.trim()) {
        return {
          ok: false,
          error: {
            code: "UNAVAILABLE",
            message:
              "The delay report could not be confirmed. Refresh before retrying.",
            retryable: false,
          },
        };
      }
      return { ok: true, data: undefined };
    } catch (error) {
      return { ok: false, error: toSupabaseApiError(error) };
    }
  }

  async completeVehicleCheck(
    input: CompleteVehicleCheckInput,
  ): Promise<ApiResult<void>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId)
      return invalid("Sign in and select a school before submitting an inspection.");
    if (
      !input.busId.trim() ||
      !input.tripId.trim() ||
      !Number.isFinite(Date.parse(input.checkedAt)) ||
      Date.parse(input.checkedAt) > Date.now() + 2 * 60 * 1000
    ) {
      return invalid(
        "A valid assigned vehicle, trip and inspection time are required.",
      );
    }

    const keys = new Set<string>();
    for (const item of input.items) {
      if (
        !item.key.trim() ||
        item.key.length > 80 ||
        !item.label.trim() ||
        item.label.length > 160 ||
        typeof item.passed !== "boolean" ||
        keys.has(item.key) ||
        (item.notes !== undefined &&
          (item.notes.trim().length < 2 || item.notes.length > 500))
      ) {
        return invalid("Check that all inspection items are complete and valid.");
      }
      keys.add(item.key);
    }

    if (
      input.items.length !== 8 ||
      input.safeToOperate !== input.items.every((item) => item.passed)
    ) {
      return invalid(
        "Complete all eight inspection checks and verify the vehicle result.",
      );
    }

    try {
      const { data, error } = await this.client.rpc<string>("complete_vehicle_check", {
        p_school_id: schoolId,
        p_bus_id: input.busId.trim(),
        p_trip_id: input.tripId.trim(),
        p_items: input.items,
        p_safe_to_operate: input.safeToOperate,
        p_checked_at: input.checkedAt,
      });
      if (error) return { ok: false, error: toSupabaseApiError(error) };
      if (typeof data !== "string" || !data.trim()) {
        return {
          ok: false,
          error: {
            code: "UNAVAILABLE",
            message:
              "The vehicle check could not be confirmed. Refresh before retrying.",
            retryable: false,
          },
        };
      }
      return { ok: true, data: undefined };
    } catch (error) {
      return { ok: false, error: toSupabaseApiError(error) };
    }
  }

  async recordBusPosition(input: RecordBusPositionInput): Promise<ApiResult<void>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId)
      return invalid("Sign in and select a school before sharing trip location.");
    if (
      !input.tripId.trim() ||
      !Number.isFinite(input.longitude) ||
      input.longitude < -180 ||
      input.longitude > 180 ||
      !Number.isFinite(input.latitude) ||
      input.latitude < -90 ||
      input.latitude > 90 ||
      !Number.isFinite(Date.parse(input.recordedAt)) ||
      Date.parse(input.recordedAt) > Date.now() + 2 * 60 * 1000 ||
      Date.parse(input.recordedAt) < Date.now() - 10 * 60 * 1000 ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        input.idempotencyKey,
      ) ||
      (input.headingDegrees !== undefined &&
        (!Number.isFinite(input.headingDegrees) ||
          input.headingDegrees < 0 ||
          input.headingDegrees >= 360)) ||
      (input.speedKph !== undefined &&
        (!Number.isFinite(input.speedKph) ||
          input.speedKph < 0 ||
          input.speedKph > 200)) ||
      (input.accuracyMeters !== undefined &&
        (!Number.isFinite(input.accuracyMeters) ||
          input.accuracyMeters < 0 ||
          input.accuracyMeters > 1000))
    ) {
      return invalid("A valid active trip location and timestamp are required.");
    }

    try {
      const { error } = await this.client.rpc<void>("record_bus_position", {
        p_school_id: schoolId,
        p_trip_id: input.tripId.trim(),
        p_longitude: input.longitude,
        p_latitude: input.latitude,
        p_heading_degrees: input.headingDegrees ?? null,
        p_speed_kph: input.speedKph ?? null,
        p_accuracy_meters: input.accuracyMeters ?? null,
        p_recorded_at: input.recordedAt,
        p_idempotency_key: input.idempotencyKey,
      });
      if (error) return { ok: false, error: toSupabaseApiError(error) };
      return { ok: true, data: undefined };
    } catch (error) {
      return { ok: false, error: toSupabaseApiError(error) };
    }
  }

  async verifyHandover(input: VerifyHandoverInput): Promise<ApiResult<void>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId)
      return invalid("Sign in and select a school before verifying handover.");
    if (
      !input.tripId.trim() ||
      !input.childId.trim() ||
      !input.collectorId.trim() ||
      !/^\d{4,8}$/.test(input.pin)
    ) {
      return invalid("A valid trip, child, approved collector and PIN are required.");
    }

    try {
      const { data, error } = await this.client.rpc<boolean>("verify_handover", {
        p_school_id: schoolId,
        p_trip_id: input.tripId,
        p_child_id: input.childId,
        p_collector_id: input.collectorId,
        p_pin: input.pin,
      });
      if (error) return { ok: false, error: toSupabaseApiError(error) };
      if (data !== true) {
        return {
          ok: false,
          error: {
            code: "FORBIDDEN",
            message: "The handover could not be verified. Check the collector and PIN.",
            retryable: false,
          },
        };
      }
      return { ok: true, data: undefined };
    } catch (error) {
      return { ok: false, error: toSupabaseApiError(error) };
    }
  }

  async recordChildStatus(input: ChildStatusInput): Promise<ApiResult<void>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId)
      return invalid("Sign in and select a school before recording a child status.");
    if (
      !input.tripId.trim() ||
      !input.childId.trim() ||
      !["on_board", "absent"].includes(input.status) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        input.idempotencyKey,
      ) ||
      !Number.isFinite(Date.parse(input.recordedAt)) ||
      Date.parse(input.recordedAt) > Date.now() + 2 * 60 * 1000 ||
      Date.parse(input.recordedAt) < Date.now() - 24 * 60 * 60 * 1000
    ) {
      return invalid(
        "A valid trip, child, recording time and idempotency key are required.",
      );
    }

    try {
      const { error } = await this.client.rpc<void>("record_child_status", {
        p_school_id: schoolId,
        p_trip_id: input.tripId,
        p_child_id: input.childId,
        p_recorded_at: input.recordedAt,
        p_idempotency_key: input.idempotencyKey,
        p_status: input.status,
      });
      if (error) return { ok: false, error: toSupabaseApiError(error) };
      return { ok: true, data: undefined };
    } catch (error) {
      return { ok: false, error: toSupabaseApiError(error) };
    }
  }

  async raiseSos(input: {
    tripId?: string;
    latitude?: number;
    longitude?: number;
  }): Promise<ApiResult<void>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId) return invalid("Sign in and select a school before raising SOS.");
    if (input.latitude !== undefined || input.longitude !== undefined) {
      return invalid(
        "Location-aware SOS is unavailable because the current database RPC does not accept coordinates.",
      );
    }

    try {
      const { error } = await this.client.rpc<string>("raise_sos", {
        p_school_id: schoolId,
        p_trip_id: input.tripId,
      });
      if (error) return { ok: false, error: toSupabaseApiError(error) };
      return { ok: true, data: undefined };
    } catch (error) {
      return { ok: false, error: toSupabaseApiError(error) };
    }
  }
}
