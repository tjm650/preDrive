import type { ApiResult, PageRequest, PageResult } from "../api/types";
import type {
  Alert,
  Bus,
  Child,
  TripChildManifestEntry,
  ClassGroup,
  Incident,
  Invoice,
  School,
  StaffMember,
  TeacherClassroomRegister,
  TransportRoute,
  Trip,
} from "../../types";
import {
  mapBus,
  mapChild,
  mapChildTripRecord,
  mapClassGroup,
  mapSchool,
  mapStaffMember,
  mapTrip,
  mapRoute,
  type DatabaseRow,
} from "./mappers";
import {
  selectOne,
  selectPage,
  type ReadPageOptions,
  type SupabaseReadClient,
} from "./read";

const SCHOOL_COLUMNS =
  "id,name,status,address,timezone,indicative_zig_per_usd,created_at,updated_at";
const CHILD_COLUMNS =
  "id,school_id,first_name,last_name,date_of_birth,class_group_id,status,profile_image_path,created_at,updated_at,class_groups(name)";
const CLASS_GROUP_COLUMNS =
  "id,school_id,name,age_range_label,active,created_at,updated_at";
const STAFF_COLUMNS =
  "id,school_id,user_id,full_name,role,phone,active,created_at,updated_at";
const BUS_COLUMNS =
  "id,school_id,registration_number,make,model,capacity,status,created_at,updated_at";
const ROUTE_COLUMNS =
  "id,school_id,name,code,status,assigned_bus_id,created_at,updated_at,route_stops(id,name,address,stop_order,location,active)";
const TRIP_COLUMNS =
  "id,school_id,route_id,bus_id,supervisor_id,driver_id,direction,status,scheduled_at,started_at,ended_at,created_at,updated_at";
const TRIP_CHILD_COLUMNS =
  "id,school_id,trip_id,child_id,status,recorded_by,last_event_at,created_at,updated_at,children!trip_children_child_school_fkey(id,school_id,first_name,last_name,date_of_birth,class_group_id,status,profile_image_path,created_at,updated_at,class_groups(name))";

function rlsReadUnavailable<T>(domain: string): ApiResult<T> {
  return {
    ok: false,
    error: {
      code: "UNAVAILABLE",
      message: `The ${domain} read endpoint is not enabled for authenticated users yet. No records were changed. Please try again after the secure read policy is deployed.`,
      retryable: false,
    },
  };
}

function mapPage<T>(
  page: PageResult<DatabaseRow>,
  mapper: (row: DatabaseRow) => T,
): ApiResult<PageResult<T>> {
  try {
    return {
      ok: true,
      data: {
        ...page,
        items: page.items.map(mapper),
      },
    };
  } catch {
    return {
      ok: false,
      error: {
        code: "UNAVAILABLE",
        message: "Some records could not be loaded. Please try again.",
        retryable: true,
      },
    };
  }
}

function mapOne<T>(
  result: ApiResult<DatabaseRow>,
  mapper: (row: DatabaseRow) => T,
): ApiResult<T> {
  if (!result.ok) return result;
  try {
    return { ok: true, data: mapper(result.data) };
  } catch {
    return {
      ok: false,
      error: {
        code: "UNAVAILABLE",
        message: "The record could not be loaded. Please try again.",
        retryable: true,
      },
    };
  }
}

function activeSchoolRequired<T>(): ApiResult<T> {
  return {
    ok: false,
    error: {
      code: "UNAUTHENTICATED",
      message: "Sign in and select a school to continue.",
      retryable: false,
    },
  };
}

/**
 * Read-only domain adapter foundation.
 *
 * All requests use the injected, user-authenticated Supabase client and are
 * scoped to the runtime's active school. Database RLS remains authoritative.
 *
 * Write operations and domain reads whose database-to-contract mapping is
 * not yet verified are intentionally not exposed here.
 */
export class SupabaseDomainReadAdapter {
  constructor(
    private readonly client: SupabaseReadClient,
    private readonly getActiveSchoolId: () => string | null,
  ) {}

  private async listSchoolPage<T>(
    request: PageRequest,
    options: Omit<ReadPageOptions, "schoolId">,
    mapper: (row: DatabaseRow) => T,
  ): Promise<ApiResult<PageResult<T>>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId) return activeSchoolRequired();

    const result = await selectPage<DatabaseRow>(
      this.client,
      { ...options, schoolId },
      request,
    );
    return result.ok ? mapPage(result.data, mapper) : result;
  }

  async getCurrentSchool(): Promise<ApiResult<School>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId) {
      return {
        ok: false,
        error: {
          code: "UNAUTHENTICATED",
          message: "Sign in and select a school to continue.",
          retryable: false,
        },
      };
    }

    const result = await selectOne<DatabaseRow>(
      this.client,
      "schools",
      SCHOOL_COLUMNS,
      schoolId,
    );
    return mapOne(result, mapSchool);
  }

  async listChildren(request: PageRequest): Promise<ApiResult<PageResult<Child>>> {
    return this.listSchoolPage(
      request,
      {
        table: "children",
        columns: CHILD_COLUMNS,
        orderBy: "last_name",
        ascending: true,
      },
      mapChild,
    );
  }

  async getChild(childId: string): Promise<ApiResult<Child>> {
    const schoolId = this.getActiveSchoolId();
    if (!schoolId) return activeSchoolRequired();

    const result = await selectOne<DatabaseRow>(
      this.client,
      "children",
      CHILD_COLUMNS,
      childId,
      { schoolId },
    );
    return mapOne(result, mapChild);
  }

  async listClassGroups(
    request: PageRequest,
  ): Promise<ApiResult<PageResult<ClassGroup>>> {
    return this.listSchoolPage(
      request,
      {
        table: "class_groups",
        columns: CLASS_GROUP_COLUMNS,
        orderBy: "name",
        ascending: true,
      },
      mapClassGroup,
    );
  }

  async getTeacherRegister(): Promise<ApiResult<TeacherClassroomRegister>> {
    return rlsReadUnavailable("Teacher classroom assignment");
  }

  async listStaff(request: PageRequest): Promise<ApiResult<PageResult<StaffMember>>> {
    return this.listSchoolPage(
      request,
      {
        table: "staff_members",
        columns: STAFF_COLUMNS,
        orderBy: "full_name",
        ascending: true,
      },
      mapStaffMember,
    );
  }

  async listBuses(request: PageRequest): Promise<ApiResult<PageResult<Bus>>> {
    return this.listSchoolPage(
      request,
      {
        table: "buses",
        columns: BUS_COLUMNS,
        orderBy: "registration_number",
        ascending: true,
      },
      mapBus,
    );
  }

  async listRoutes(
    request: PageRequest,
  ): Promise<ApiResult<PageResult<TransportRoute>>> {
    return this.listSchoolPage(
      request,
      {
        table: "transport_routes",
        columns: ROUTE_COLUMNS,
        orderBy: "name",
        ascending: true,
      },
      mapRoute,
    );
  }

  async listIncidents(_request: PageRequest): Promise<ApiResult<PageResult<Incident>>> {
    return rlsReadUnavailable("Incident");
  }

  async listTrips(request: PageRequest): Promise<ApiResult<PageResult<Trip>>> {
    return this.listSchoolPage(
      request,
      {
        table: "trips",
        columns: TRIP_COLUMNS,
        orderBy: "scheduled_at",
        ascending: false,
      },
      mapTrip,
    );
  }

  async listChildManifest(
    tripId: string,
    request: PageRequest,
  ): Promise<ApiResult<PageResult<TripChildManifestEntry>>> {
    if (!tripId.trim()) {
      return {
        ok: false,
        error: {
          code: "VALIDATION",
          message: "Select an assigned trip to load its child manifest.",
          retryable: false,
        },
      };
    }

    const result = await this.listSchoolPage(
      request,
      {
        table: "trip_children",
        columns: TRIP_CHILD_COLUMNS,
        orderBy: "created_at",
        ascending: true,
        filters: [{ column: "trip_id", value: tripId }],
      },
      (row) => {
        const child = row.children;
        if (typeof child !== "object" || child === null || Array.isArray(child)) {
          throw new Error("Invalid trip child record");
        }
        return {
          child: mapChild(child as DatabaseRow),
          record: mapChildTripRecord(row),
        };
      },
    );
    return result;
  }

  async listInvoices(_request: PageRequest): Promise<ApiResult<PageResult<Invoice>>> {
    return rlsReadUnavailable("Invoice");
  }

  async listAlerts(_request: PageRequest): Promise<ApiResult<PageResult<Alert>>> {
    return rlsReadUnavailable("Alert");
  }
}
