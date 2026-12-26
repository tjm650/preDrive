import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import { createPageRequest } from "@predrive/shared/api";
import type { Child, TransportRoute, Trip } from "@predrive/shared/types";
import { AdminShell } from "../../components/admin/AdminShell";
import { PageHeader } from "../../components/admin/PageHeader";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { getWebApi } from "../../lib/api";

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export default function AdminReports() {
  const [children, setChildren] = useState<Child[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const request = createPageRequest(1, 100);
      const [childrenResult, tripsResult, routesResult] = await Promise.all([
        getWebApi().children.list(request),
        getWebApi().transport.listTrips(request),
        getWebApi().transport.listRoutes(request),
      ]);
      if (!childrenResult.ok) throw new Error(childrenResult.error.message);
      if (!tripsResult.ok) throw new Error(tripsResult.error.message);
      if (!routesResult.ok) throw new Error(routesResult.error.message);
      setChildren(childrenResult.data.items);
      setTrips(tripsResult.data.items);
      setRoutes(routesResult.data.items);
    } catch (loadError) {
      setChildren([]);
      setTrips([]);
      setRoutes([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "School reports could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  function downloadTrips() {
    const routeNames = new Map(routes.map((route) => [route.id, route.name]));
    const rows = [
      ["Trip ID", "Route", "Direction", "Status", "Scheduled at"],
      ...trips.map((trip) => [
        trip.id,
        routeNames.get(trip.routeId) ?? "Route unavailable",
        trip.direction === "to_school" ? "To school" : "From school",
        trip.status.replace("_", " "),
        trip.scheduledAt,
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `predrive-trips-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  const activeTrips = trips.filter(
    (trip) => trip.status === "active" || trip.status === "attention_required",
  ).length;
  const scheduledTrips = trips.filter((trip) => trip.status === "scheduled").length;
  const completedTrips = trips.filter((trip) => trip.status === "completed").length;

  return (
    <>
      <Head>
        <title>Reports | preDrive</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <AdminShell>
        <PageHeader
          title="Reports"
          description="Review the selected school's learner and transport activity."
        />
        <div className="grid gap-6">
          {loading ? (
            <Card className="p-10 text-center text-sm text-ink/65" aria-live="polite">
              Loading school reports…
            </Card>
          ) : error ? (
            <Card className="border-danger/30 p-6" role="alert">
              <h2 className="font-bold">Reports unavailable</h2>
              <p className="mt-2 text-sm text-ink/70">{error}</p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => void loadReport()}
              >
                Try again
              </Button>
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="p-5">
                  <p className="text-sm font-medium text-ink/65">Learners</p>
                  <p className="mt-2 font-display text-3xl font-bold">
                    {children.length}
                  </p>
                </Card>
                <Card className="p-5">
                  <p className="text-sm font-medium text-ink/65">Active trips</p>
                  <p className="mt-2 font-display text-3xl font-bold">{activeTrips}</p>
                </Card>
                <Card className="p-5">
                  <p className="text-sm font-medium text-ink/65">Scheduled trips</p>
                  <p className="mt-2 font-display text-3xl font-bold">
                    {scheduledTrips}
                  </p>
                </Card>
                <Card className="p-5">
                  <p className="text-sm font-medium text-ink/65">Completed trips</p>
                  <p className="mt-2 font-display text-3xl font-bold">
                    {completedTrips}
                  </p>
                </Card>
              </div>
              <Card className="p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-bold">Transport activity</h2>
                    <p className="mt-1 text-sm text-ink/65">
                      Trip status and schedule for this school.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={downloadTrips}
                    disabled={trips.length === 0}
                  >
                    Download CSV
                  </Button>
                </div>
                {trips.length === 0 ? (
                  <p className="mt-5 rounded-xl bg-canvas p-6 text-center text-sm text-ink/65">
                    No transport trips are available for this school.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-line text-xs uppercase tracking-wide text-ink/60">
                          <th className="px-3 py-3">Route</th>
                          <th className="px-3 py-3">Direction</th>
                          <th className="px-3 py-3">Scheduled</th>
                          <th className="px-3 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {trips.slice(0, 25).map((trip) => (
                          <tr
                            key={trip.id}
                            className="border-b border-line last:border-0"
                          >
                            <td className="px-3 py-4 font-semibold">
                              {routes.find((route) => route.id === trip.routeId)
                                ?.name ?? "Route unavailable"}
                            </td>
                            <td className="px-3 py-4">
                              {trip.direction === "to_school"
                                ? "To school"
                                : "From school"}
                            </td>
                            <td className="px-3 py-4">{trip.scheduledAt}</td>
                            <td className="px-3 py-4 capitalize">
                              {trip.status.replace("_", " ")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
              <p className="text-xs leading-5 text-ink/60">
                This report contains only records returned by the authenticated school
                API. Attendance and financial analytics require their respective secure
                data services.
              </p>
            </>
          )}
        </div>
      </AdminShell>
    </>
  );
}
