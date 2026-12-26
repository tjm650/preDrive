import type { ApiResult, PageRequest, PageResult } from "./types";
import type {
  SignInInput,
  PasswordResetInput,
  UpdateSchoolSettingsInput,
  CreateChildInput,
  CreateBusInput,
  CreateTransportRouteInput,
  UpdateBusInput,
  UpdateTransportRouteInput,
  StartTripInput,
  EndTripInput,
  ReportTripDelayInput,
  CompleteVehicleCheckInput,
  RecordBusPositionInput,
  ChildStatusInput,
  RecordClassAttendanceInput,
  VerifyHandoverInput,
  InitiatePaymentInput,
  CreateIncidentInput,
} from "./inputs";
import type {
  UserProfile,
  School,
  SchoolMembership,
  Child,
  ClassGroup,
  StaffMember,
  Bus,
  TransportRoute,
  Trip,
  TripChildManifestEntry,
  TeacherClassroomRegister,
  Alert,
  Incident,
  Invoice,
  Payment,
  PaymentReceipt,
  ApprovedCollector,
} from "../../types";
export interface AuthSession {
  user: UserProfile;
  memberships: SchoolMembership[];
  activeSchool: School | null;
  expiresAt: string;
}
export interface PreDriveApi {
  auth: {
    signIn(input: SignInInput): Promise<ApiResult<AuthSession>>;
    signOut(): Promise<ApiResult<void>>;
    getSession(): Promise<ApiResult<AuthSession | null>>;
    requestPasswordReset(input: PasswordResetInput): Promise<ApiResult<void>>;
    switchSchool(schoolId: string): Promise<ApiResult<AuthSession>>;
  };
  school: {
    getCurrent(): Promise<ApiResult<School>>;
    update(input: UpdateSchoolSettingsInput): Promise<ApiResult<School>>;
  };
  children: {
    list(request: PageRequest): Promise<ApiResult<PageResult<Child>>>;
    get(childId: string): Promise<ApiResult<Child>>;
    create(input: CreateChildInput): Promise<ApiResult<Child>>;
    update(
      childId: string,
      input: Partial<CreateChildInput>,
    ): Promise<ApiResult<Child>>;
  };
  classGroups: {
    list(request: PageRequest): Promise<ApiResult<PageResult<ClassGroup>>>;
  };
  classroom: {
    getTeacherRegister(): Promise<ApiResult<TeacherClassroomRegister>>;
    recordAttendance(input: RecordClassAttendanceInput): Promise<ApiResult<void>>;
  };
  staff: { list(request: PageRequest): Promise<ApiResult<PageResult<StaffMember>>> };
  transport: {
    listBuses(request: PageRequest): Promise<ApiResult<PageResult<Bus>>>;
    createBus(input: CreateBusInput): Promise<ApiResult<Bus>>;
    updateBus(busId: string, input: UpdateBusInput): Promise<ApiResult<Bus>>;
    listRoutes(request: PageRequest): Promise<ApiResult<PageResult<TransportRoute>>>;
    createRoute(input: CreateTransportRouteInput): Promise<ApiResult<TransportRoute>>;
    updateRoute(
      routeId: string,
      input: UpdateTransportRouteInput,
    ): Promise<ApiResult<TransportRoute>>;
    listTrips(request: PageRequest): Promise<ApiResult<PageResult<Trip>>>;
    startTrip(input: StartTripInput): Promise<ApiResult<Trip>>;
    endTrip(input: EndTripInput): Promise<ApiResult<Trip>>;
    reportTripDelay(input: ReportTripDelayInput): Promise<ApiResult<void>>;
    completeVehicleCheck(input: CompleteVehicleCheckInput): Promise<ApiResult<void>>;
    recordBusPosition(input: RecordBusPositionInput): Promise<ApiResult<void>>;
    listChildManifest(
      tripId: string,
      request: PageRequest,
    ): Promise<ApiResult<PageResult<TripChildManifestEntry>>>;
    recordChildStatus(input: ChildStatusInput): Promise<ApiResult<void>>;
    verifyHandover(input: VerifyHandoverInput): Promise<ApiResult<void>>;
    listApprovedCollectors(childId: string): Promise<ApiResult<ApprovedCollector[]>>;
  };
  safety: {
    listAlerts(request: PageRequest): Promise<ApiResult<PageResult<Alert>>>;
    listIncidents(request: PageRequest): Promise<ApiResult<PageResult<Incident>>>;
    createIncident(input: CreateIncidentInput): Promise<ApiResult<Incident>>;
    raiseSos(input: {
      tripId?: string;
      latitude?: number;
      longitude?: number;
    }): Promise<ApiResult<void>>;
  };
  finance: {
    listInvoices(request: PageRequest): Promise<ApiResult<PageResult<Invoice>>>;
    initiatePayment(input: InitiatePaymentInput): Promise<ApiResult<Payment>>;
    getReceipt(paymentId: string): Promise<ApiResult<PaymentReceipt>>;
  };
}
