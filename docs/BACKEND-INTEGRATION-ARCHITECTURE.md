# preDrive backend integration architecture

## Purpose and source of truth

This is the implementation blueprint for integrating the existing Next.js
website and Expo application with the preDrive backend. It describes what the
clients call, what the database/API must guarantee, and where the current
integration is incomplete. It is not a claim that every operation is deployed
or production-ready.

The executable frontend contract is
[`frontend/shared/lib/api/contract.ts`](../frontend/shared/lib/api/contract.ts),
its inputs/results in `frontend/shared/lib/api/`, and response models in
`frontend/shared/types/`. The operation inventory is
[API-CONTRACT.md](./API-CONTRACT.md). The committed migration chain is the
schema starting point; the actual remote database must be inspected and
compared before rollout. See [DATABASE-SCHEMA.md](./DATABASE-SCHEMA.md) and
[MIGRATIONS.md](./MIGRATIONS.md).

**Contract change rule:** do not make a client depend on a new RPC, table,
Edge Function or realtime topic without first adding a typed shared operation
and updating the inventory. Conversely, do not design a database response
from an old API document when the shared TypeScript contract has changed.

## Recommended architecture

```text
Next.js website ─┐
                 ├─ Supabase Auth (publishable client key; user JWT)
Expo application ┘
                      │
                      ├─ PostgREST reads (safe projections + RLS)
                      ├─ PostgREST RPCs (atomic domain transitions)
                      ├─ Edge Functions (privileged/external integrations)
                      └─ Realtime (only for explicitly authorized topics)
                                  │
                                  ▼
             PostgreSQL + PostGIS + RLS + audit/outbox tables
                                  │
                   trusted scheduled/queue workers
                                  │
             push/email/payment providers (server secrets only)
```

### Request-path rules

1. Both clients use the signed-in user's Supabase session and publishable key.
   Normal reads and writes must not use a service-role client.
2. Read-only operations use narrow PostgREST projections over the authenticated
   user's JWT. RLS is the final authorization boundary.
3. Use a single database transaction/RPC for state transitions that span
   multiple rows or carry safety, finance, audit or idempotency requirements.
4. Use Edge Functions for privileged work such as invitation delivery,
   payment-provider calls/webhooks, push/email delivery, and scheduled jobs.
   Edge Functions must validate the caller and tenant before doing work; their
   service credentials never leave the server.
5. The frontend's selected `schoolId` is context, not proof of authorization.
   The current adapter may pass `p_school_id`; every RPC must verify
   `auth.uid()` is an active member of that school with the required role.
6. Return typed domain DTOs, not raw database rows, provider payloads, PIN
   hashes, internal lockout state, or unfiltered error strings.
7. Prefer Postgres-generated IDs/timestamps and authoritative server state.
   Client timestamps are event context and must be validated and bounded.

This architecture does not require inventing a separate REST server for the
current contract. Supabase PostgREST/RPC is the transport already used by the
shared adapter. Edge Functions complement it where a trusted server boundary
is necessary.

## Contract-wide request/response behavior

- Every shared operation resolves to `ApiResult<T>`:
  `{ ok: true, data }` or `{ ok: false, error }`.
- Errors map to `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION`,
  `CONFLICT`, `RATE_LIMITED`, `NETWORK`, `UNAVAILABLE` or `UNKNOWN`.
  Include a safe user message, `retryable`, optional field errors and a
  correlation ID. Never expose raw Postgres, Edge Function or provider errors.
- List methods accept one-based `page` and `pageSize`; default is 25, maximum 100. Use deterministic order with a unique tie-breaker and exact count where
  the UI displays totals. The current contract has no search/filter/sort
  parameters; add those types before depending on server-side filters.
- Date-only data such as date of birth stays `YYYY-MM-DD`. Event timestamps
  are ISO-8601 instants; persist as `timestamptz` (UTC) and display with the
  school's `Africa/Harare` timezone.
- IDs are opaque strings in TypeScript and UUIDs in the current database.
- `Money` is `{ amount: number, currency: "USD" | "ZiG" }`; database payment
  amounts are integer minor units. The adapter currently assumes 100 minor
  units per displayed unit. Confirm the ZiG currency scale with the product
  owner and keep conversion/rounding identical in SQL, provider callbacks and
  UI before issuing real invoices.
- The frontend expects camelCase domain objects. Keep snake_case-to-camelCase
  conversion in the shared adapter/mappers, not in every screen.
- A successful command means the database transaction committed. For money,
  this does **not** mean external payment settlement; for location, it means
  the server accepted the position; for handover, it means server-side PIN
  verification succeeded.

## Feature-to-backend map

### Website: school administrator

| Screen/workflow                       | Frontend operations                                                                                 | Backend data and required behavior                                                                                                                                                         |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sign-in, session and school selection | `auth.signIn`, `getSession`, `signOut`, `switchSchool`, `requestPasswordReset`                      | Supabase Auth; profiles, active school memberships and invitation lifecycle. Server verifies membership/role on every request.                                                             |
| Overview dashboard                    | `school.getCurrent`; first page of children, buses, routes, alerts, incidents and invoices (counts) | Tenant-scoped projections and exact totals. Current alert/incident/invoice reads fail closed until secure read policies/RPCs exist.                                                        |
| Children                              | `children.list/get/create/update`, `classGroups.list`                                               | School-scoped child/class reads; transactional create; authorized and audited edit. Guardian-child relationships and collector administration are not exposed by this API.                 |
| Fleet and routes                      | `transport.listBuses/listRoutes/createBus/updateBus/createRoute/updateRoute`                        | Bus lifecycle; route plus ordered stops in one transaction. List reads are implemented; fleet and route mutations currently return unavailable.                                            |
| Journeys/trips                        | `transport.listTrips`, `startTrip`, `endTrip`                                                       | Trips joined to safe route/bus/staff summary fields. Enforce assigned driver/supervisor, legal state transitions, and one active trip per constrained assignment/vehicle.                  |
| Staff                                 | `staff.list`                                                                                        | School-scoped role-safe staff projection. Invitation creation is not a shared client operation, even though server-side invitation infrastructure exists in the migrations/docs.           |
| Safety                                | `safety.listAlerts`, `listIncidents`, `createIncident`                                              | Recipient/role-scoped alert and incident reads; safe incident creation; audit and notification outbox. The two list reads currently fail closed.                                           |
| Finance                               | `finance.listInvoices`, `initiatePayment`, `getReceipt`                                             | Guardian/admin-scoped invoice projections; payment initiation and immutable provider-confirmed result; receipt issuance after settlement. Invoice and receipt reads currently fail closed. |
| Settings                              | `school.update`                                                                                     | Admin-only school name/address/indicative exchange rate update with audit history. Resolve the settings-table vs legacy schools-column discrepancy below.                                  |
| Reports                               | Existing pages derive operational summaries from current API data                                   | There is no report/export API contract. Do not promise downloadable reports until a typed operation and authorized aggregate are agreed.                                                   |

### Mobile: guardian

| Workflow                 | Current integration                                                             | Backend requirement                                                                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linked children          | `children.list`                                                                 | Return only children linked to the authenticated guardian; avoid broad school-wide child data.                                                                                               |
| Current journey          | `transport.listTrips/listRoutes`; helper `get_child_trip_eta`                   | Expose only trips relevant to linked children, with active-trip details and a guardian-authorized ETA. Historical journey access depends on RLS and is not guaranteed by the current policy. |
| Live bus position        | Driver can submit `recordBusPosition`; no shared position-read operation exists | Add a typed read/subscription contract before returning location to guardians. Enforce active linked trip, freshness and retention rules.                                                    |
| Fees/payment             | `finance.listInvoices/initiatePayment/getReceipt`                               | Guardian owns/has access to invoice; payment amount must not exceed balance; receipt only after verified settlement. Invoice and receipt reads are currently disabled.                       |
| Notification preferences | Mobile helpers read/write guardian-child radius (500/1000/2000 m)               | Authorize against the guardian-child link; persist per child. Do not allow arbitrary user's preferences to be queried.                                                                       |
| Notification language    | Mobile helper reads/updates `profiles.language`                                 | This field chooses notification language only; it must not change platform/UI language. Restrict profile updates to the signed-in user's own language field.                                 |

### Mobile: driver

| Workflow             | Frontend operations                                                         | Backend requirement                                                                                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Assignment and route | Trip/route reads                                                            | Resolve authenticated driver's active assignment. The app currently filters the first 100 fetched trips client-side; a dedicated current-assignment read should be considered before production scale. |
| Start/end trip       | `startTrip`, `endTrip`                                                      | Atomic state transition with assignment and vehicle checks; reject duplicate/invalid transitions; return the updated `Trip`.                                                                           |
| Foreground GPS       | `recordBusPosition` every ~30 seconds or 50 metres while sharing is enabled | Accept only active trips assigned to caller; validate coordinates/time/accuracy; idempotently update current position and append history; stop accepting after trip end.                               |
| Vehicle inspection   | `completeVehicleCheck` (eight client-submitted items)                       | Validate allowed check keys and required item count on server; persist immutable inspection and derive safe-to-operate server-side; block unsafe vehicle from starting if product policy requires it.  |
| Delay/SOS            | `reportTripDelay`, `raiseSos`                                               | Confirm active assignment; save durable event; enqueue notifications. Current SOS RPC does not accept coordinates and the adapter rejects coordinate-bearing requests.                                 |

### Mobile: supervisor

| Workflow            | Frontend operations                        | Backend requirement                                                                                                                                                |
| ------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Assigned operations | Staff/trip/route/bus reads                 | Restrict trip visibility and command authority to assigned supervisor or an explicitly authorized admin.                                                           |
| Child manifest      | `listChildManifest`                        | Return trip children with minimal child/class data and current server-confirmed status; paginate.                                                                  |
| Boarding/absence    | `recordChildStatus`                        | Permit only `on_board` or `absent` for an assigned active trip; append an immutable event, enforce idempotency, and update materialized current status atomically. |
| Collector/handover  | `listApprovedCollectors`, `verifyHandover` | Safe collector projection excludes PIN hashes and lock internals; verify PIN server-side with rate limit/lockout; commit handover and audit event atomically.      |
| Incident/SOS        | `createIncident`, `raiseSos`               | Record who/when/what; validate school, trip and child relationships; dispatch via an outbox.                                                                       |

### Mobile: teacher

| Workflow                | Frontend operations            | Backend requirement                                                                                                                                                                       |
| ----------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Assigned class/register | `classroom.getTeacherRegister` | Determine teacher from `auth.uid()`, load only their assigned class and active children, and return today's register/statuses. This call currently returns unavailable.                   |
| Record attendance       | `classroom.recordAttendance`   | Authorize the same teacher/class assignment; validate child membership/date/status; idempotently store attendance and return an explicit result. This call currently returns unavailable. |

## Shared operation implementation map

“Adapter wired” describes the frontend's current implementation path, not proof
that a live project has the required policy, signature or data. Check the
committed migration and the target environment before enabling each feature.

| Operation group                        | Current frontend path                                                                               | Backend contract to implement or verify                                                                                                                                                        |
| -------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth (5 methods)                       | Supabase Auth/session adapter                                                                       | Auth lifecycle, invitation acceptance, membership switching and profile projection.                                                                                                            |
| School get/update                      | Direct school read/update under user JWT                                                            | RLS must enforce admin-only update. Current adapter reads/writes `schools.indicative_zig_per_usd`; see schema decision.                                                                        |
| Children list/get/create/update        | RLS reads; `create_child` RPC; direct RLS update                                                    | Confirm teacher/guardian/admin projections and update audit semantics.                                                                                                                         |
| Class groups list                      | RLS read                                                                                            | Ensure appropriate role scope and safe projection.                                                                                                                                             |
| Teacher register/attendance            | Returns explicit unavailable                                                                        | Add class assignment and attendance contracts; suggested data design below.                                                                                                                    |
| Staff list                             | RLS read                                                                                            | Avoid exposing unrelated profile fields; invitation is a separate server-side workflow.                                                                                                        |
| Bus/route/trip lists                   | RLS reads with mapper projections                                                                   | Stable ordering, joins, role scope and assignment filtering. Trip mapper requires non-null `supervisorId`, while DB schema permits a nullable supervisor; resolve without fabricating a value. |
| Bus create/update; route create/update | Explicitly unavailable                                                                              | Add audited bus RPC and transactional route+stops RPCs; don't perform parent/child writes as separate browser requests.                                                                        |
| Start/end trip                         | `start_trip`, `end_trip` RPCs                                                                       | Verify actor assignment, status transitions, one-active-trip constraints, timestamps and idempotent retry semantics.                                                                           |
| Delay report                           | `report_trip_delay` RPC                                                                             | Validate reason, text length, delay range, active assignment and notification/audit behavior.                                                                                                  |
| Vehicle inspection                     | `complete_vehicle_check` RPC                                                                        | Validate server-side checklist and result; return a definitive committed result.                                                                                                               |
| GPS upload                             | `record_bus_position` RPC                                                                           | Verify assignment/active state, timestamp bounds, coordinate ranges, idempotency and history retention. No guardian position read is in the shared API.                                        |
| Manifest/status/handover               | `trip_children` RLS read; `record_child_status` and `verify_handover` RPCs; safe collector-list RPC | Enforce assigned active trip, valid status transitions, append-only event/audit history, idempotency and server-only PIN verification.                                                         |
| Alert/incident reads                   | Explicitly unavailable                                                                              | Add reviewed RLS policies or role-scoped read RPCs, including recipient rules for guardians/staff. Do not fix by granting broad table access.                                                  |
| Create incident                        | `create_incident` RPC, followed by a row read                                                       | Avoid ambiguous success: return a safe DTO from the RPC or ensure a narrowly scoped post-write read policy exists. The transaction may commit even if the follow-up read fails.                |
| SOS                                    | `raise_sos` RPC                                                                                     | Existing signature accepts school and optional trip only; decide and version coordinate support rather than silently ignoring coordinates.                                                     |
| Invoice reads/receipt                  | Explicitly unavailable                                                                              | Add guardian/admin-scoped projections and settled-payment receipt access. Define pending/no-receipt behavior.                                                                                  |
| Payment initiation                     | `initiate_payment` RPC                                                                              | Current operation creates a pending/manual/simulated request. Real settlement requires provider-side confirmation, webhook signature verification, idempotency and reconciliation.             |

### RPC wire map currently called by the adapter

These are the names and argument keys used by the current shared Supabase
adapter. Treat this as the PostgREST RPC wire contract: changing a function
name, argument name, nullability or return shape requires a coordinated
adapter/type change. Every `p_school_id` below is derived from the active
session and must still be checked against `auth.uid()` in SQL.

| RPC                                | Arguments used by client                                                                                                                               | Expected result/use                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `create_child`                     | `p_school_id`, `p_first_name`, `p_last_name`, `p_date_of_birth`, `p_class_group_id`                                                                    | Child UUID; adapter then reads and maps the created child row.                                                                        |
| `list_approved_collectors`         | `p_school_id`, `p_child_id`                                                                                                                            | Array of safe collector rows; exclude PIN hash and lockout fields.                                                                    |
| `start_trip`                       | `p_school_id`, `p_trip_id`, `p_started_at`                                                                                                             | Updated trip row mapped to `Trip`.                                                                                                    |
| `end_trip`                         | `p_school_id`, `p_trip_id`, `p_ended_at`                                                                                                               | Updated trip row mapped to `Trip`.                                                                                                    |
| `report_trip_delay`                | `p_school_id`, `p_trip_id`, `p_reason`; optional `p_description`, `p_estimated_delay_minutes`                                                          | Non-empty delay report identifier; no success until RPC confirms it.                                                                  |
| `complete_vehicle_check`           | `p_school_id`, `p_bus_id`, `p_trip_id`, `p_items`, `p_safe_to_operate`, `p_checked_at`                                                                 | Non-empty inspection identifier. Validate item keys/count and derive safety server-side.                                              |
| `record_bus_position`              | `p_school_id`, `p_trip_id`, `p_longitude`, `p_latitude`, `p_heading_degrees`, `p_speed_kph`, `p_accuracy_meters`, `p_recorded_at`, `p_idempotency_key` | No row is consumed by the client; return a definitive RPC success/error.                                                              |
| `record_child_status`              | `p_school_id`, `p_trip_id`, `p_child_id`, `p_recorded_at`, `p_idempotency_key`, `p_status`                                                             | No row is consumed by the client; return success only after status/event commit.                                                      |
| `verify_handover`                  | `p_school_id`, `p_trip_id`, `p_child_id`, `p_collector_id`, `p_pin`                                                                                    | Boolean `true` is required for client success. Never echo the PIN.                                                                    |
| `raise_sos`                        | `p_school_id`, optional `p_trip_id`                                                                                                                    | Current adapter sends no coordinates. Define a contract change before extending it.                                                   |
| `create_incident`                  | `p_school_id`, `p_title`, `p_description`, `p_severity`, optional `p_trip_id`, `p_child_id`                                                            | Incident UUID; current adapter then reads/maps the row, so ensure that read is authorized or return a DTO instead.                    |
| `initiate_payment`                 | `p_school_id`, `p_invoice_id`, `p_amount_minor`, `p_currency`, `p_method`, `p_idempotency_key`                                                         | Payment row with identifiers, integer minor amount, currency, method, state, reference, actor and timestamps. Pending is not settled. |
| `set_guardian_notification_radius` | `p_school_id`, `p_child_id`, `p_radius_meters`                                                                                                         | Current mobile helper expects RPC success/error for 500/1000/2000 metres.                                                             |
| `get_child_trip_eta`               | `p_school_id`, `p_trip_id`, `p_child_id`                                                                                                               | Number of minutes or null; authorize guardian-child and trip association server-side.                                                 |

## Data model guidance

The repository already has a substantial migration-defined schema. Treat these
as domain groups to preserve/verify, not as instructions to recreate tables
blindly:

| Domain                      | Existing schema concepts                                                                                                                                                           | Integration requirements                                                                                                                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity/tenancy            | `schools`, `profiles`, `school_memberships`, `staff_members`, `school_invitations`                                                                                                 | Profiles are global Auth identities. Membership binds user, school, role and active state. Every operation must check active membership.                                                        |
| Children/classrooms         | `class_groups`, `children`, `guardian_children`, `approved_collectors`, `temporary_collectors`                                                                                     | All school-owned rows carry `school_id`; protect child PII; guardian access follows explicit links; collector secrets are never in read projections.                                            |
| Transport                   | `buses`, `transport_routes`, `route_stops`, `route_schedules`, `trips`, `trip_children`, `trip_events`, `bus_positions`, `bus_position_history`, `vehicle_checks`, `delay_reports` | Use foreign keys that prevent cross-school references. Keep event history append-only and current state consistent with its event log. Store route geometry as geospatial data only where used. |
| Safety                      | `incidents`, `alerts`, `alert_recipients`, `sos_events`, `broadcasts`, `notification_deliveries`                                                                                   | Keep event/audit history and delivery state separate. An alert is visible only to authorized recipients/roles. Use an outbox for reliable notification retries.                                 |
| Finance                     | `fee_items`, `invoices`, `invoice_lines`, `payments`, `payment_attempts`, `bank_transfer_submissions`, `refunds`, `credit_notes`, `receipts`                                       | Treat invoices/receipts as auditable financial records. Do not let a client set settlement status or mutate a receipt. Provider webhooks are authoritative.                                     |
| Settings/privacy/operations | `settings`, `consent_records`, `device_tokens`, `deletion_requests`, `setup_progress`, `audit_log`, `rate_limit_events`, `webhook_events`                                          | Keep consent, audit, rate limit and provider idempotency data private; define retention/worker access separately from user-facing reads.                                                        |

### Relational and projection recommendations

- Add/retain `school_id` on every school-owned table and use composite
  foreign keys or equivalent constraints to ensure referenced children,
  trips, routes, buses and staff belong to the same school.
- Enforce uniqueness at the database layer for school-scoped identifiers such
  as bus registration, route code and invoice number where product rules
  require it.
- Keep mutable current-state rows separate from append-only events for trips,
  child boarding/absence/handover, payment attempts, audit and SOS history.
- Add indexes beginning with `school_id` and the common filter/order columns,
  e.g. `(school_id, status, scheduled_at)`, `(trip_id, created_at)` and
  `(school_id, child_id)`; confirm with query plans, not guesses.
- Return purpose-built projections. A guardian child DTO must not include
  another guardian's contacts or collector PIN fields; a staff projection
  should not include auth/security internals.
- Teacher integration needs an explicit assignment relation (for example
  `teacher_class_assignments`) and dated attendance records (for example
  `class_attendance`). Do not infer a teacher's class from names or client
  filters. A useful unique key is school + class + child + attendance date or
  session, with actor and timestamps recorded for audit.
- **School exchange-rate discrepancy:** the API model exposes
  `School.indicativeZigPerUsd`, the current adapter updates
  `schools.indicative_zig_per_usd`, while `DATABASE-SCHEMA.md` describes
  `settings.indicative_zig_per_usd` as authoritative. Choose one canonical
  source. Prefer a compatibility RPC/projection during migration, update the
  adapter and tests, then retire the legacy column only after all clients are
  moved.
- **Trip assignment discrepancy:** the shared `Trip` requires
  `supervisorId: string`; the database allows `trips.supervisor_id` to be null.
  Either make the domain contract optional and update consumers, or guarantee
  an assignment before the row can be returned. Never substitute an unrelated
  staff ID.
- **Money scale:** all persisted monetary values should be integer minor
  units with explicit currency scale. Confirm the ZiG scale and change the
  shared conversion in one coordinated contract migration if it is not two
  decimal places.

## Authorization and data safety

### Roles

The shared role values are `school_admin`, `guardian`, `supervisor`, `driver`
and `teacher`. Treat client-side route guards as UX only. Authorize every SQL
read/write/RPC based on `auth.uid()`, active membership, role, school and
resource assignment.

| Role           | Minimum data scope                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `school_admin` | Operational records for active member school; audited configuration and management actions.                              |
| `guardian`     | Their own profile, explicitly linked children, relevant trips, invoices/payments and approved child collectors.          |
| `driver`       | Their own assignment and the trips/vehicle needed to operate it; GPS and driver actions only on an active assigned trip. |
| `supervisor`   | Assigned trips/manifests and safety/handover actions permitted for that trip/school.                                     |
| `teacher`      | Assigned class/register and attendance actions only for that assignment.                                                 |

### Must-have controls

- Enable RLS on every exposed school-owned table. Review policies for both
  read and write paths; RLS with no policy is safely denied but the screen
  remains unavailable.
- Use a fixed `search_path` in `SECURITY DEFINER` functions, revoke default
  execute privileges where appropriate, and grant only intended function
  execution to `authenticated` or a trusted worker role.
- Validate any client-supplied tenant ID against authenticated membership
  inside each RPC. Validate cross-entity IDs and status transitions in the
  same transaction.
- Use idempotency keys with a unique constraint scoped to operation/actor (or
  a dedicated command ledger). A repeat with the same key returns the original
  outcome; it must not create another payment, trip event or status transition.
- Keep handover PIN hashing, rate-limit counters and lock state server-only.
  Verify over TLS in a narrow RPC; never persist or log the raw PIN.
- For child and location data, minimize projections, define retention and
  consent behavior, and avoid returning location outside a relevant active
  trip.
- Record admin, finance and child-safety changes in an append-only audit
  history with actor, school, entity, action, timestamp and correlation ID.
- Put notification delivery in a transactional outbox so a committed state
  change is not lost when an email/push provider is unavailable.
- Keep payment secrets, service-role credentials and webhook signing keys in
  trusted server/Edge Function secrets only.

## Transactional workflows

| Workflow              | Single transaction must commit                                            | Retry/side-effect behavior                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create route          | Route, ordered stops, optional assignment and audit record                | Validate all stops before insert; rollback all on any invalid stop.                                                                                   |
| Start/end trip        | State transition, actor/vehicle assignment checks, event and audit rows   | Reject illegal/duplicate transitions; idempotent retry returns committed trip.                                                                        |
| Child status/handover | Current manifest status, immutable event, actor/time, idempotency record  | PIN attempt limits and lockout are atomic; no client-side status success before server confirms.                                                      |
| GPS                   | Latest position and historical sample                                     | Enforce active assigned trip and timestamp bounds; deduplicate idempotency key; expire/retain history by policy.                                      |
| Incident/SOS/delay    | Event row, audit row and notification-outbox row                          | Notification worker retries without duplicating event; command result remains committed even if provider is down.                                     |
| Payment               | Pending payment + payment attempt/idempotency record                      | Provider settlement is a separate verified server callback; reconcile out-of-order/duplicate webhooks; issue receipt only after confirmed settlement. |
| Attendance            | Dated class register event/current attendance state and audit/idempotency | Same key returns prior result; one teacher cannot write another class's register.                                                                     |

## Realtime and notification design

The shared `PreDriveApi` does not define realtime methods or event names.
Guardian overview currently refreshes periodically and requests ETA through a
server RPC; driver GPS upload exists, but a guardian bus-position read does
not. Do not subscribe clients to broad table changes.

If realtime is added, first add a typed subscription/read API and specify an
authorization matrix. A reasonable event envelope is:

```ts
interface PreDriveEvent<T> {
  id: string;
  type: string;
  occurredAt: string;
  schoolId: string;
  entityId: string;
  version?: number;
  data: T;
}
```

Candidate event types (proposed, not currently implemented) include
`trip.status_changed`, `trip.location_updated`, `trip.child_status_changed`,
`safety.alert_created`, `safety.incident_updated` and
`finance.invoice_status_changed`. Authorize each subscription against the
same tenant/resource rules as a fresh read; use an event ID/cursor for
reconnects, and fetch the authoritative entity after receiving a notification.
Never broadcast child PII, PIN data or payment-provider payloads.

Notification delivery language is the signed-in profile's `language`
(`en | sn | nd`) and is separate from application UI localization. Store
delivery attempts/results in the outbox/delivery tables, not in client state.

## Contract gaps to resolve with the frontend owner

Do these as explicit, versioned contract decisions rather than hidden backend
behavior:

1. Add read access for alert, incident, invoice and receipt screens. Choose a
   safe RLS policy or a narrowly scoped RPC for each audience.
2. Fix incident creation's post-commit read ambiguity: return a safe result
   from the RPC or provide a narrowly scoped read policy.
3. Add teacher assignment and attendance backend semantics, then wire
   `getTeacherRegister` and `recordAttendance`.
4. Add audited bus create/update and transactional route/stops create/update.
5. Resolve nullable supervisor assignment versus required frontend
   `Trip.supervisorId`.
6. Decide if SOS needs coordinates; if yes, update the shared input, RPC,
   location consent, rate limiting and tests together.
7. Add guardian bus-position read/realtime only after the UI contract, freshness
   semantics and guardian-child authorization are defined.
8. Resolve the school exchange-rate source and currency minor-unit scale.
9. Define supported search/filter/sort semantics for growing lists before
   relying on client-side filtering over the first 100 rows.
10. Define invitation management, collector CRUD, route schedule management,
    alert acknowledgement/resolution, reports/export, refund and bank-transfer
    review APIs only when those workflows are included in the product scope.

## Implementation and verification sequence

1. Inspect the target project's migrations, extensions, RLS policies, grants,
   enum values, RPC signatures and live schema. Compare them to the committed
   migrations; do not assume the development database matches repository
   files.
2. Agree and resolve contract/schema discrepancies above. Update TypeScript
   inputs, outputs and this documentation before changing the backend.
3. Implement versioned database migrations: constraints/indexes, RLS,
   grants, functions/RPCs, audit/outbox. Never edit an already-applied
   migration or replay the historical destructive reset on a populated
   project.
4. Add database tests for cross-school isolation, role restrictions, state
   transitions, idempotency, PIN lockout and finance webhook behavior.
5. Add adapter tests using the real contract to verify response mapping,
   pagination, safe errors and that denied/unavailable operations fail closed.
6. Deploy to a disposable/staging Supabase project first. Generate database
   types, run shared/web/mobile typechecks, then smoke-test each role with
   authenticated test identities and only synthetic data.
7. Verify denied paths as well as allowed paths: wrong school, wrong role,
   unassigned trip, unlinked child, stale GPS, duplicate command, invalid
   status transition, pending payment receipt and provider webhook replay.
8. Promote migrations/functions only after tests pass; monitor sanitized
   correlation IDs, outbox failures and RPC latency. Never use real child or
   payment data in test fixtures.

## Current frontend readiness boundary

The UI and shared TypeScript contracts exist, and several adapters already
call migration-backed RPCs. The adapter deliberately fails closed for
unsupported reads/writes. Production readiness still requires matching
deployed schema/policies, complete missing operations, authenticated
role-by-role end-to-end testing, provider setup, privacy/retention decisions
and release checks. No remote project state is certified by this document.
