import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import { createPageRequest } from "@predrive/shared/api";
import type { StaffMember } from "@predrive/shared/types";
import { AdminShell } from "../../components/admin/AdminShell";
import { PageHeader } from "../../components/admin/PageHeader";
import { StaffWorkspace } from "../../components/admin/StaffWorkspace";
import { getWebApi } from "../../lib/api";

export default function AdminStaff() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getWebApi().staff.list(createPageRequest(1, 100));
      if (!result.ok) throw new Error(result.error.message);
      setStaff(result.data.items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Staff records could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  return (
    <>
      <Head>
        <title>Staff | preDrive</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <AdminShell>
        <PageHeader
          title="Staff"
          description="Manage school staff access and role-specific invitations."
        />
        <StaffWorkspace
          staff={staff}
          invitations={[]}
          invitationsAvailable={false}
          loading={loading}
          error={error || undefined}
          onRetry={() => void loadStaff()}
        />
      </AdminShell>
    </>
  );
}
