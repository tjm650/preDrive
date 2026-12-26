import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import type { Bus, TransportRoute } from "@predrive/shared/types";
import { createPageRequest } from "@predrive/shared/api";
import { AdminShell } from "../../components/admin/AdminShell";
import { PageHeader } from "../../components/admin/PageHeader";
import { FleetWorkspace } from "../../components/admin/FleetWorkspace";
import { getWebApi } from "../../lib/api";

export default function AdminFleet() {
  const [buses, setBuses] = useState<Bus[]>([]);
  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadFleet = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const request = createPageRequest(1, 100);
      const [busesResult, routesResult] = await Promise.all([
        getWebApi().transport.listBuses(request),
        getWebApi().transport.listRoutes(request),
      ]);

      if (!busesResult.ok) throw new Error(busesResult.error.message);
      if (!routesResult.ok) throw new Error(routesResult.error.message);

      setBuses(busesResult.data.items);
      setRoutes(routesResult.data.items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Fleet and route records could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFleet();
  }, [loadFleet]);

  return (
    <>
      <Head>
        <title>Fleet and routes | preDrive</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <AdminShell>
        <PageHeader
          title="Fleet and routes"
          description="Register school vehicles and maintain ordered transport routes."
        />
        <FleetWorkspace
          buses={buses}
          routes={routes}
          loading={loading}
          error={error || undefined}
          onRetry={() => void loadFleet()}
        />
      </AdminShell>
    </>
  );
}
