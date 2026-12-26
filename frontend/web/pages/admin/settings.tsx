import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { LogOut } from "lucide-react";
import type { UpdateSchoolSettingsInput } from "@predrive/shared/api";
import type { School } from "@predrive/shared/types";
import { AdminShell } from "../../components/admin/AdminShell";
import { PageHeader } from "../../components/admin/PageHeader";
import { SchoolSettingsWorkspace } from "../../components/admin/SchoolSettingsWorkspace";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { getWebApi } from "../../lib/api";

export default function AdminSettings() {
  const router = useRouter();
  const [school, setSchool] = useState<School | null>(null);
  const [loadingSchool, setLoadingSchool] = useState(true);
  const [schoolError, setSchoolError] = useState("");
  const [savingSchool, setSavingSchool] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  const loadSchool = useCallback(async () => {
    setLoadingSchool(true);
    setSchoolError("");
    try {
      const result = await getWebApi().school.getCurrent();
      if (!result.ok) throw new Error(result.error.message);
      setSchool(result.data);
    } catch (loadError) {
      setSchoolError(
        loadError instanceof Error
          ? loadError.message
          : "School settings could not be loaded.",
      );
    } finally {
      setLoadingSchool(false);
    }
  }, []);

  useEffect(() => {
    void loadSchool();
  }, [loadSchool]);

  async function saveSchoolSettings(input: UpdateSchoolSettingsInput) {
    setSavingSchool(true);
    try {
      const result = await getWebApi().school.update(input);
      if (!result.ok) throw new Error(result.error.message);
      setSchool(result.data);
    } finally {
      setSavingSchool(false);
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError("");
    try {
      const result = await getWebApi().auth.signOut();
      if (!result.ok) {
        throw new Error(result.error.message);
      }
      await router.replace("/signin");
    } catch {
      setSignOutError(
        "You could not be signed out. Check your connection and try again.",
      );
      setSigningOut(false);
    }
  }

  return (
    <>
      <Head>
        <title>School settings | preDrive</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <AdminShell>
        <PageHeader
          title="School settings"
          description="Manage your school's profile and currency display settings."
        />
        <div className="grid gap-6">
          <SchoolSettingsWorkspace
            school={school}
            loading={loadingSchool}
            saving={savingSchool}
            error={schoolError || undefined}
            onRetry={() => void loadSchool()}
            onSave={saveSchoolSettings}
          />
          <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-canvas text-ink">
                <LogOut size={19} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-bold text-ink">Account access</h2>
                <p className="mt-1 text-sm text-ink/65">
                  Sign out of this school administrator account on this device.
                </p>
                {signOutError ? (
                  <p role="alert" className="mt-2 text-sm text-danger">
                    {signOutError}
                  </p>
                ) : null}
              </div>
            </div>
            <Button
              type="button"
              variant="danger"
              loading={signingOut}
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="shrink-0"
            >
              Sign out
            </Button>
          </Card>
        </div>
      </AdminShell>
    </>
  );
}
