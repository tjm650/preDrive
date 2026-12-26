import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import { createPageRequest } from "@predrive/shared/api";
import type { CreateChildInput } from "@predrive/shared/api";
import type { Child, ClassGroup } from "@predrive/shared/types";
import { AdminShell } from "../../components/admin/AdminShell";
import { PageHeader } from "../../components/admin/PageHeader";
import { ChildrenWorkspace } from "../../components/admin/ChildrenWorkspace";
import { getWebApi } from "../../lib/api";

export default function AdminChildren() {
  const [children, setChildren] = useState<Child[]>([]);
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [classError, setClassError] = useState("");

  const loadChildren = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getWebApi().children.list(createPageRequest(1, 100));
      if (!result.ok) throw new Error(result.error.message);
      setChildren(result.data.items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Child records could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadClassGroups = useCallback(async () => {
    setLoadingClasses(true);
    setClassError("");
    try {
      const result = await getWebApi().classGroups.list(createPageRequest(1, 100));
      if (!result.ok) throw new Error(result.error.message);
      setClasses(result.data.items);
    } catch (loadError) {
      setClasses([]);
      setClassError(
        loadError instanceof Error
          ? loadError.message
          : "Class groups could not be loaded.",
      );
    } finally {
      setLoadingClasses(false);
    }
  }, []);

  useEffect(() => {
    void loadChildren();
    void loadClassGroups();
  }, [loadChildren, loadClassGroups]);

  const createChild = useCallback(
    async (input: CreateChildInput) => {
      const result = await getWebApi().children.create(input);
      if (!result.ok) throw new Error(result.error.message);
      setChildren((current) => [
        result.data,
        ...current.filter((child) => child.id !== result.data.id),
      ]);
      void loadChildren();
    },
    [loadChildren],
  );

  return (
    <>
      <Head>
        <title>Children | preDrive</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <AdminShell>
        <PageHeader
          title="Children"
          description="Manage learner records and school class assignments."
        />
        <ChildrenWorkspace
          children={children}
          classes={classes}
          loading={loading}
          error={error || undefined}
          classesLoading={loadingClasses}
          classesError={classError || undefined}
          onRetry={() => {
            void loadChildren();
            void loadClassGroups();
          }}
          onCreate={
            !loadingClasses && !classError && classes.some((group) => group.active)
              ? createChild
              : undefined
          }
        />
      </AdminShell>
    </>
  );
}
