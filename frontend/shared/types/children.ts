import type { EntityId, SchoolOwnedRecord } from "./common";
import type { StaffMember } from "./identity";
export type ChildStatus = "active" | "inactive" | "withdrawn";
export type ChildTripStatus = "pending" | "on_board" | "absent" | "handed_over";
export type CollectorRelationship =
  "parent" | "guardian" | "relative" | "authorised_caregiver" | "other";
export interface ClassGroup extends SchoolOwnedRecord {
  name: string;
  ageRangeLabel: string;
  active: boolean;
}
export interface Child extends SchoolOwnedRecord {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  classGroupId: EntityId;
  classGroupName?: string;
  status: ChildStatus;
  profileImage?: string;
}
export interface GuardianChildRelationship extends SchoolOwnedRecord {
  guardianUserId: EntityId;
  childId: EntityId;
  relationship: CollectorRelationship;
  primaryContact: boolean;
}
export interface ApprovedCollector extends SchoolOwnedRecord {
  childId: EntityId;
  fullName: string;
  relationship: CollectorRelationship;
  phone: string;
  active: boolean;
}
export interface ChildTripRecord extends SchoolOwnedRecord {
  tripId: EntityId;
  childId: EntityId;
  status: ChildTripStatus;
  recordedAt?: string;
  recordedBy?: EntityId;
  confirmationPending: boolean;
}
export interface TripChildManifestEntry {
  child: Child;
  record: ChildTripRecord;
}
export type ClassroomAttendanceStatus = "present" | "absent" | "late" | "not_recorded";
export interface TeacherAttendanceEntry {
  child: Child;
  status: ClassroomAttendanceStatus;
  recordedAt?: string;
}
export interface TeacherClassroomRegister {
  teacher: StaffMember;
  classGroup: ClassGroup;
  entries: TeacherAttendanceEntry[];
  canRecordAttendance: boolean;
}
