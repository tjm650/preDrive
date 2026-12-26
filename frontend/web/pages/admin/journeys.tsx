import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import { createPageRequest } from "@predrive/shared/api";
import type { TransportRoute, Trip } from "@predrive/shared/types";
import { AdminShell } from "../../components/admin/AdminShell";
import { PageHeader } from "../../components/admin/PageHeader";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { getWebApi } from "../../lib/api";

function scheduledAtLabel(value: string): string {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return "Schedule unavailable";

  return `${new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(timestamp)} UTC`;
}

export default function AdminJourneys() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadJourneys = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const request = createPageRequest(1, 100);
      const [tripResult, routeResult] = await Promise.all([
        getWebApi().transport.listTrips(request),
        getWebApi().transport.listRoutes(request),
      ]);

      if (!tripResult.ok) throw new Error(tripResult.error.message);
      if (!routeResult.ok) throw new Error(routeResult.error.message);

      setTrips(tripResult.data.items);
      setRoutes(routeResult.data.items);
    } catch (loadError) {
      setTrips([]);
      setRoutes([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Journey records could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadJourneys();
  }, [loadJourneys]);

  const activeTrips = trips.filter(
    (trip) => trip.status === "active" || trip.status === "attention_required",
  ).length;
  const scheduledTrips = trips.filter((trip) => trip.status === "scheduled").length;

  return (
    <>
      <Head>
        <title>Live journeys | preDrive</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <AdminShell>
        <PageHeader
          title="Live journeys"
          description="Review school transport trips and their current status."
        />
        <div className="grid gap-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm font-medium text-ink/65">Active trips</p>
              <p className="mt-2 font-display text-3xl font-bold">{activeTrips}</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm font-medium text-ink/65">Scheduled trips</p>
              <p className="mt-2 font-display text-3xl font-bold">{scheduledTrips}</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm font-medium text-ink/65">Trips loaded</p>
              <p className="mt-2 font-display text-3xl font-bold">{trips.length}</p>
            </Card>
          </div>

          {loading ? (
            <Card className="p-10 text-center text-sm text-ink/65" aria-live="polite">
              Loading school journeys…
            </Card>
          ) : error ? (
            <Card className="border-danger/30 p-6" role="alert">
              <h2 className="font-bold">Journey data unavailable</h2>
              <p className="mt-2 text-sm text-ink/70">{error}</p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => void loadJourneys()}
              >
                Try again
              </Button>
            </Card>
          ) : trips.length === 0 ? (
            <Card className="p-10 text-center">
              <h2 className="font-bold">No journeys found</h2>
              <p className="mt-2 text-sm text-ink/65">
                Trips will appear here after they are scheduled for this school.
              </p>
            </Card>
          ) : (
            <Card className="divide-y divide-line px-5">
              {trips.map((trip) => {
                const route = routes.find((candidate) => candidate.id === trip.routeId);
                const status = trip.status.replace("_", " ");

                return (
                  <article
                    key={trip.id}
                    className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <h2 className="font-bold">
                        {route?.name ?? "Route details unavailable"}
                      </h2>
                      <p className="mt-1 text-sm text-ink/65">
                        {trip.direction === "to_school" ? "To school" : "From school"} ·{" "}
                        {scheduledAtLabel(trip.scheduledAt)}
                      </p>
                    </div>
                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        trip.status === "active" || trip.status === "attention_required"
                          ? "bg-warning/10 text-warning"
                          : trip.status === "completed"
                            ? "bg-success/10 text-success"
                            : "bg-canvas text-ink/65"
                      }`}
                    >
                      {status}
                    </span>
                  </article>
                );
              })}
            </Card>
          )}

          <p className="text-xs leading-5 text-ink/60">
            Journey status is shown from the school transport records. This view does
            not display vehicle location or historical GPS data.
          </p>
        </div>
      </AdminShell>
    </>
  );
}
