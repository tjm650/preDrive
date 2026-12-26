import { useCallback, useEffect, useState } from "react";
import type { RecordClassAttendanceInput } from "@predrive/shared/api";
import type {
  TeacherClassroomRegister,
  ClassroomAttendanceStatus,
} from "@predrive/shared/types";
import { createIdempotencyKey } from "@/src/lib/idempotency";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";

type AttendanceEntryStatus = Exclude<ClassroomAttendanceStatus, "not_recorded">;

export function useTeacherRegister() {
  const [register, setRegister] = useState<TeacherClassroomRegister | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    if (!mobilePreDriveApi) {
      setRegister(null);
      setError("The secure school connection is not configured on this build.");
      setLoading(false);
      return;
    }

    try {
      const result = await mobilePreDriveApi.classroom.getTeacherRegister();
      if (!result.ok) throw new Error(result.error.message);
      setRegister(result.data);
    } catch (loadError) {
      setRegister(null);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Your assigned class register could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const recordAttendance = useCallback(
    async (childId: string, status: AttendanceEntryStatus): Promise<void> => {
      if (!mobilePreDriveApi || !register?.canRecordAttendance) {
        throw new Error("Attendance recording is not enabled for your assigned class.");
      }
      const input: RecordClassAttendanceInput = {
        childId,
        status,
        recordedAt: new Date().toISOString(),
        idempotencyKey: createIdempotencyKey(),
      };
      const result = await mobilePreDriveApi.classroom.recordAttendance(input);
      if (!result.ok) throw new Error(result.error.message);
      await reload();
    },
    [register, reload],
  );

  return { register, loading, error, reload, recordAttendance };
}
