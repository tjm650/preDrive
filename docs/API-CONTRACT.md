# Frontend API contract inventory

## Authority and companion architecture

`frontend/shared/lib/api/contract.ts`, `inputs.ts`, `types.ts` and
`frontend/shared/types/` are the source of truth for the client-facing
`PreDriveApi`. The backend integration plan, security model, current adapter
status and feature-to-data mapping are in
[BACKEND-INTEGRATION-ARCHITECTURE.md](./BACKEND-INTEGRATION-ARCHITECTURE.md).
Update the shared TypeScript contract and this inventory together whenever a
new client operation is approved.

The current interface has **38 methods**:

| Namespace   | Methods |
| ----------- | ------: |
| auth        |       5 |
| school      |       2 |
| children    |       4 |
| classGroups |       1 |
| classroom   |       2 |
| staff       |       1 |
| transport   |      16 |
| safety      |       4 |
| finance     |       3 |
| **Total**   |  **38** |

## Operations

### Auth

- `signIn(SignInInput): ApiResult<AuthSession>`
- `signOut(): ApiResult<void>`
- `getSession(): ApiResult<AuthSession | null>`
- `requestPasswordReset(PasswordResetInput): ApiResult<void>`
- `switchSchool(schoolId): ApiResult<AuthSession>`

`AuthSession` contains the user profile, memberships, active school and session
expiry. Passwords and tokens are never part of domain API payloads.

### School

- `getCurrent(): ApiResult<School>`
- `update(UpdateSchoolSettingsInput): ApiResult<School>`

Settings input is limited to name, address and the indicative ZiG-per-USD rate.

### Children and classes

- `children.list(PageRequest): ApiResult<PageResult<Child>>`
- `children.get(childId): ApiResult<Child>`
- `children.create(CreateChildInput): ApiResult<Child>`
- `children.update(childId, Partial<CreateChildInput>): ApiResult<Child>`
- `classGroups.list(PageRequest): ApiResult<PageResult<ClassGroup>>`

Child create requires first name, last name, date of birth and class-group ID.

### Classroom

- `getTeacherRegister(): ApiResult<TeacherClassroomRegister>`
- `recordAttendance(RecordClassAttendanceInput): ApiResult<void>`

Attendance input contains child ID, `present | absent | late`, an ISO timestamp
and an idempotency key. The register identifies the authenticated teacher's
assigned class, its children and each child's current attendance status.

### Staff

- `list(PageRequest): ApiResult<PageResult<StaffMember>>`

Staff invitation/creation is not a method in this client contract.

### Transport

- `listBuses(PageRequest): ApiResult<PageResult<Bus>>`
- `createBus(CreateBusInput): ApiResult<Bus>`
- `updateBus(busId, UpdateBusInput): ApiResult<Bus>`
- `listRoutes(PageRequest): ApiResult<PageResult<TransportRoute>>`
- `createRoute(CreateTransportRouteInput): ApiResult<TransportRoute>`
- `updateRoute(routeId, UpdateTransportRouteInput): ApiResult<TransportRoute>`
- `listTrips(PageRequest): ApiResult<PageResult<Trip>>`
- `startTrip(StartTripInput): ApiResult<Trip>`
- `endTrip(EndTripInput): ApiResult<Trip>`
- `reportTripDelay(ReportTripDelayInput): ApiResult<void>`
- `completeVehicleCheck(CompleteVehicleCheckInput): ApiResult<void>`
- `recordBusPosition(RecordBusPositionInput): ApiResult<void>`
- `listChildManifest(tripId, PageRequest): ApiResult<PageResult<TripChildManifestEntry>>`
- `recordChildStatus(ChildStatusInput): ApiResult<void>`
- `verifyHandover(VerifyHandoverInput): ApiResult<void>`
- `listApprovedCollectors(childId): ApiResult<ApprovedCollector[]>`

Route create input includes an ordered list of stops and optional bus ID.
Updates can replace route metadata, status or stops. Child trip status is
`on_board | absent`; each status event includes the trip, child, ISO timestamp
and idempotency key. Handover supplies a collector ID and a short-lived PIN for
server verification; never persist or log the raw PIN.

GPS input includes trip ID, longitude, latitude, optional heading/speed/accuracy,
recorded timestamp and idempotency key. It is sent only while a driver has
explicitly enabled foreground location sharing for an active assigned trip.

### Safety

- `listAlerts(PageRequest): ApiResult<PageResult<Alert>>`
- `listIncidents(PageRequest): ApiResult<PageResult<Incident>>`
- `createIncident(CreateIncidentInput): ApiResult<Incident>`
- `raiseSos({ tripId?, latitude?, longitude? }): ApiResult<void>`

Incident input includes title, description, severity and optional trip/child
IDs. The current database SOS RPC does not accept coordinates; the adapter
returns a validation error rather than silently dropping supplied coordinates.

### Finance

- `listInvoices(PageRequest): ApiResult<PageResult<Invoice>>`
- `initiatePayment(InitiatePaymentInput): ApiResult<Payment>`
- `getReceipt(paymentId): ApiResult<PaymentReceipt>`

Payment input contains invoice ID, amount/currency, method and idempotency key.
Successful initiation means only that a payment request was created; it does
not mean the provider settled the payment.

## Input field reference

The shared TypeScript interfaces remain authoritative; this table summarizes
the fields a backend implementation must accept.

| Input                             | Fields and constrained values                                                                                                                         |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SignInInput`                     | `email`, `password`                                                                                                                                   |
| `PasswordResetInput`              | `email`                                                                                                                                               |
| `UpdateSchoolSettingsInput`       | `name`, `address`, `indicativeZigPerUsd`                                                                                                              |
| `CreateChildInput`                | `firstName`, `lastName`, `dateOfBirth`, `classGroupId`                                                                                                |
| `CreateBusInput`                  | `registrationNumber`, `make`, `model`, `capacity`                                                                                                     |
| `UpdateBusInput`                  | Optional create fields plus status `active`, `maintenance` or `inactive`                                                                              |
| `CreateTransportRouteInput`       | `name`, `code`, ordered `stops[{name,address,order}]`, optional `busId`                                                                               |
| `UpdateTransportRouteInput`       | Optional route fields, status `active` or `inactive`, optional replacement `stops`                                                                    |
| `StartTripInput` / `EndTripInput` | `tripId`, `startedAt` / `endedAt`                                                                                                                     |
| `ReportTripDelayInput`            | `tripId`, reason `traffic`, `vehicle_issue`, `road_closure`, `weather` or `other`, optional `description` and `estimatedDelayMinutes`                 |
| `CompleteVehicleCheckInput`       | `busId`, `tripId`, `items[{key,label,passed,notes?}]`, `safeToOperate`, `checkedAt`; exactly eight unique items are currently expected by the adapter |
| `RecordBusPositionInput`          | `tripId`, `longitude`, `latitude`, optional `headingDegrees`, `speedKph`, `accuracyMeters`, `recordedAt`, UUID `idempotencyKey`                       |
| `ChildStatusInput`                | `tripId`, `childId`, status `on_board` or `absent`, `recordedAt`, UUID `idempotencyKey`                                                               |
| `RecordClassAttendanceInput`      | `childId`, status `present`, `absent` or `late`, `recordedAt`, `idempotencyKey`                                                                       |
| `VerifyHandoverInput`             | `tripId`, `childId`, `collectorId`, raw `pin` for one-time server verification only                                                                   |
| `InitiatePaymentInput`            | `invoiceId`, `amount: {amount,currency}`, `method`, `idempotencyKey`                                                                                  |
| `CreateIncidentInput`             | `title`, `description`, severity `low`, `medium`, `high` or `critical`, optional `tripId` and `childId`                                               |
| `raiseSos` input                  | Optional `tripId`, `latitude`, `longitude`; current RPC/adapter does not accept coordinates                                                           |

**Payment method mismatch to resolve:** the shared `PaymentMethod` type
contains `ecocash | cbz_transfer | cabs_transfer | card`, while the current
payment adapter accepts only the first three. Its existing RPC creates a
pending/manual/simulated request, not a card or mobile-money provider
settlement. Agree supported methods and update the shared type, adapter and
backend together before exposing real payments.

## Common request/result rules

- Methods return `{ ok: true, data }` or `{ ok: false, error }`.
- Error codes: `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION`,
  `CONFLICT`, `RATE_LIMITED`, `NETWORK`, `UNAVAILABLE`, `UNKNOWN`.
- Errors include a safe user-facing message and `retryable`; optional details
  are `fieldErrors` and `correlationId`.
- Pagination is one-based, defaults to page size 25 and is capped at 100.
- `PageRequest` currently carries only `page` and `pageSize`; search, filters,
  ordering and realtime subscriptions are not part of this shared contract.
- `schoolId` on domain records is response data. Do not add a caller-trusted
  school ID to an input; derive the selected school from the authenticated
  membership and validate it again in RLS/RPC logic.

## Additional mobile data calls outside `PreDriveApi`

The mobile app currently has a few explicit, typed helper calls in
`frontend/mobile/src/lib/mobile-api.ts`. They are backend integration
requirements too, but are not yet part of the shared cross-platform contract:

- Read/update the signed-in profile's `language` for **notifications only**.
  This preference does not change application UI language.
- Read the signed-in guardian's notification-radius preferences.
- Set guardian notification radius to 500, 1000 or 2000 metres.
- Calculate a server-authorized child/trip ETA.

The current guardian overview refreshes periodically. The shared API does not
define a bus-position read, alert acknowledgement, realtime event stream or
push-delivery API.

## Deliberate contract boundaries

The current interface does not provide client operations for invitations,
guardian-child linking, collector management, route schedules/assignments,
trip cancellation, data exports/deletion, bulk imports, report downloads,
refunds, bank-transfer review, alert acknowledgement/resolution, incident
resolution, offline synchronization or generic realtime subscriptions. Some
database tables/functions exist for these capabilities; that does not make
them frontend-integrated. Add a typed shared operation before wiring a new
screen to one of them.
