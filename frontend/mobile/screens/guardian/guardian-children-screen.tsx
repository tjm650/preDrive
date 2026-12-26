import { useCallback, useEffect, useState } from "react";
import type { Child } from "@predrive/shared/types";
import { AppScreen, ScreenHeading } from "@/components/ui";
import { GuardianChildDirectory } from "@/components/guardian";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";

export default function GuardianChildrenScreen() {
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadChildren = useCallback(async () => {
    setLoading(true);
    setError("");
    if (!mobilePreDriveApi) {
      setChildren([]);
      setError("The secure school connection is not configured on this build.");
      setLoading(false);
      return;
    }

    try {
      const result = await mobilePreDriveApi.children.list({
        page: 1,
        pageSize: 100,
      });
      if (!result.ok) throw new Error(result.error.message);
      setChildren(result.data.items);
    } catch (loadError) {
      setChildren([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Linked child profiles could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadChildren();
  }, [loadChildren]);

  const classGroupNames = Object.fromEntries(
    children.flatMap((child) =>
      child.classGroupName ? [[child.classGroupId, child.classGroupName]] : [],
    ),
  );

  return (
    <AppScreen>
      <ScreenHeading
        title="My children"
        subtitle="Child profiles linked to your guardian account."
      />
      <GuardianChildDirectory
        children={children}
        classGroupNames={classGroupNames}
        loading={loading}
        error={error || null}
        onRetry={() => void loadChildren()}
      />
    </AppScreen>
  );
}
