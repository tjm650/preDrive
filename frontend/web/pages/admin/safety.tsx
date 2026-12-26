import { useCallback, useEffect, useState, type FormEvent } from "react";
import Head from "next/head";
import { createPageRequest, type CreateIncidentInput } from "@predrive/shared/api";
import type { Alert, Incident, IncidentSeverity } from "@predrive/shared/types";
import { AdminShell } from "../../components/admin/AdminShell";
import { PageHeader } from "../../components/admin/PageHeader";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { TextField } from "../../components/ui/TextField";
import { getWebApi } from "../../lib/api";

const severities: IncidentSeverity[] = ["low", "medium", "high", "critical"];

export default function AdminSafety() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [incidentError, setIncidentError] = useState("");
  const [alertError, setAlertError] = useState("");
  const [loadingIncidents, setLoadingIncidents] = useState(true);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<IncidentSeverity>("medium");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  const loadIncidents = useCallback(async () => {
    setLoadingIncidents(true);
    setIncidentError("");
    try {
      const result = await getWebApi().safety.listIncidents(createPageRequest(1, 100));
      if (!result.ok) throw new Error(result.error.message);
      setIncidents(result.data.items);
    } catch (loadError) {
      setIncidents([]);
      setIncidentError(
        loadError instanceof Error
          ? loadError.message
          : "Incident records could not be loaded.",
      );
    } finally {
      setLoadingIncidents(false);
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    setLoadingAlerts(true);
    setAlertError("");
    try {
      const result = await getWebApi().safety.listAlerts(createPageRequest(1, 100));
      if (!result.ok) throw new Error(result.error.message);
      setAlerts(result.data.items);
    } catch (loadError) {
      setAlerts([]);
      setAlertError(
        loadError instanceof Error
          ? loadError.message
          : "Safety alerts could not be loaded.",
      );
    } finally {
      setLoadingAlerts(false);
    }
  }, []);

  useEffect(() => {
    void loadIncidents();
    void loadAlerts();
  }, [loadIncidents, loadAlerts]);

  async function submitIncident(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSuccess("");
    const input: CreateIncidentInput = {
      title: title.trim(),
      description: description.trim(),
      severity,
    };
    if (input.title.length < 3 || input.description.length < 8) {
      setFormError(
        "Use a title of at least 3 characters and a description of at least 8.",
      );
      return;
    }

    setSaving(true);
    try {
      const result = await getWebApi().safety.createIncident(input);
      if (!result.ok) throw new Error(result.error.message);
      setTitle("");
      setDescription("");
      setSeverity("medium");
      setSuccess("Incident submitted to the school safety service.");
      void loadIncidents();
      void loadAlerts();
    } catch (saveError) {
      setFormError(
        saveError instanceof Error
          ? saveError.message
          : "The incident could not be submitted. No success was confirmed.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Head>
        <title>Safety and incidents | preDrive</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <AdminShell>
        <PageHeader
          title="Safety and incidents"
          description="Review safety alerts and record incidents for this school."
        />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
          <div className="grid content-start gap-6">
            <Card className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Safety alerts</h2>
                  <p className="mt-1 text-sm text-ink/65">
                    Alerts raised by the school safety service.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => void loadAlerts()}
                  disabled={loadingAlerts}
                >
                  Refresh
                </Button>
              </div>
              {loadingAlerts ? (
                <p className="mt-5 text-sm text-ink/65" aria-live="polite">
                  Loading safety alerts…
                </p>
              ) : alertError ? (
                <p
                  role="alert"
                  className="mt-5 rounded-xl bg-canvas p-4 text-sm text-ink/70"
                >
                  {alertError}
                </p>
              ) : alerts.length === 0 ? (
                <p className="mt-5 rounded-xl bg-canvas p-4 text-sm text-ink/65">
                  No safety alerts are available.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-line">
                  {alerts.map((alert) => (
                    <article key={alert.id} className="py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold">{alert.title}</h3>
                        <span className="text-xs font-semibold capitalize text-ink/65">
                          {alert.severity} · {alert.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-6 text-ink/70">
                        {alert.message}
                      </p>
                      <time
                        className="mt-2 block text-xs text-ink/55"
                        dateTime={alert.createdAt}
                      >
                        {alert.createdAt}
                      </time>
                    </article>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Incident register</h2>
                  <p className="mt-1 text-sm text-ink/65">
                    School incidents and their current status.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => void loadIncidents()}
                  disabled={loadingIncidents}
                >
                  Refresh
                </Button>
              </div>
              {loadingIncidents ? (
                <p className="mt-5 text-sm text-ink/65" aria-live="polite">
                  Loading incident records…
                </p>
              ) : incidentError ? (
                <p
                  role="alert"
                  className="mt-5 rounded-xl bg-canvas p-4 text-sm text-ink/70"
                >
                  {incidentError}
                </p>
              ) : incidents.length === 0 ? (
                <p className="mt-5 rounded-xl bg-canvas p-4 text-sm text-ink/65">
                  No incidents are available.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-line">
                  {incidents.map((incident) => (
                    <article key={incident.id} className="py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold">{incident.title}</h3>
                        <span className="text-xs font-semibold capitalize text-ink/65">
                          {incident.severity} · {incident.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-6 text-ink/70">
                        {incident.description}
                      </p>
                      <time
                        className="mt-2 block text-xs text-ink/55"
                        dateTime={incident.occurredAt}
                      >
                        {incident.occurredAt}
                      </time>
                    </article>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <Card className="h-fit p-5">
            <h2 className="text-lg font-bold">Report an incident</h2>
            <p className="mt-1 text-sm leading-6 text-ink/65">
              Submitting creates a school incident and its associated safety alert. For
              immediate danger, contact emergency services directly.
            </p>
            <form
              className="mt-5 grid gap-4"
              onSubmit={(event) => void submitIncident(event)}
            >
              <TextField
                label="Incident title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={160}
                required
                disabled={saving}
              />
              <div className="grid gap-1.5">
                <label htmlFor="incident-severity" className="text-sm font-semibold">
                  Severity
                </label>
                <select
                  id="incident-severity"
                  value={severity}
                  onChange={(event) =>
                    setSeverity(event.target.value as IncidentSeverity)
                  }
                  disabled={saving}
                  className="min-h-12 rounded-xl border border-line bg-surface px-3 text-base"
                >
                  {severities.map((value) => (
                    <option key={value} value={value}>
                      {value[0].toUpperCase() + value.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="incident-description" className="text-sm font-semibold">
                  What happened?
                </label>
                <textarea
                  id="incident-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={5000}
                  rows={5}
                  required
                  disabled={saving}
                  className="min-h-32 rounded-xl border border-line bg-surface px-3 py-3 text-base"
                />
              </div>
              {formError ? (
                <p role="alert" className="text-sm text-danger">
                  {formError}
                </p>
              ) : null}
              {success ? (
                <p role="status" className="text-sm text-success">
                  {success}
                </p>
              ) : null}
              <Button type="submit" fullWidth disabled={saving} loading={saving}>
                Submit incident report
              </Button>
            </form>
          </Card>
        </div>
      </AdminShell>
    </>
  );
}
