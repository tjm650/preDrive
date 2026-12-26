import { AppScreen, ScreenHeading } from "@/components/ui";
import { TeacherAttendanceRegister } from "@/components/teacher";
import { useTeacherRegister } from "@/src/hooks/use-teacher-register";

export default function TeacherAttendanceScreen() {
  const { register, loading, error, reload, recordAttendance } = useTeacherRegister();

  return (
    <AppScreen>
      <ScreenHeading
        eyebrow="TEACHER"
        title="Class attendance"
        subtitle="Record and review attendance for your assigned learners."
      />
      <TeacherAttendanceRegister
        entries={register?.entries ?? []}
        loading={loading}
        error={error || null}
        onRetry={() => void reload()}
        onUpdate={
          register?.canRecordAttendance
            ? (childId, status) => recordAttendance(childId, status)
            : undefined
        }
      />
    </AppScreen>
  );
}
