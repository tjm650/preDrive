import { useState, type FormEvent } from "react";
import { useRouter } from "next/router";
import type { AuthCopy } from "./auth-copy";
import { Button } from "../ui/Button";
import { TextField } from "../ui/TextField";
import { getWebApi } from "../../lib/api";
import { setWebSessionPersistence } from "../../lib/supabase/client";

export function SignInForm({
  copy,
  serviceUnavailable = false,
}: {
  copy: AuthCopy;
  serviceUnavailable?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = email.trim();
    const next = {
      email: !normalized
        ? copy.requiredEmail
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
          ? copy.invalidEmail
          : undefined,
      password: password ? undefined : copy.requiredPassword,
    };
    setErrors(next);
    setMessage("");
    if (next.email || next.password || loading) return;
    if (serviceUnavailable) {
      setMessage(copy.authenticationUnavailable);
      return;
    }

    setLoading(true);
    try {
      // Configure the cookie lifetime before Supabase creates or writes its
      // session. Tokens remain in Supabase's cookie-backed SSR storage, never
      // localStorage; unchecked means browser-session cookies.
      setWebSessionPersistence(keepSignedIn);
      const api = getWebApi();
      const result = await api.auth.signIn({ email: normalized, password });
      if (!result.ok) {
        setMessage(result.error.message);
        return;
      }

      // Reapply the selected expiry after Supabase has written its session
      // cookies. Future token refreshes use the same preference in setAll().
      setWebSessionPersistence(keepSignedIn);

      const activeSchool = result.data.activeSchool;
      const membership = activeSchool
        ? result.data.memberships.find(
            (item) => item.schoolId === activeSchool.id && item.active,
          )
        : undefined;

      if (membership?.role !== "school_admin") {
        setWebSessionPersistence(false);
        await api.auth.signOut();
        setMessage(
          "This account uses the preDrive mobile app. Contact your school if you need dashboard access.",
        );
        return;
      }

      const requestedPath =
        typeof router.query.next === "string" &&
        router.query.next.startsWith("/") &&
        !router.query.next.startsWith("//")
          ? router.query.next
          : "/admin";
      await router.replace(requestedPath);
    } catch {
      setMessage(copy.authenticationUnavailable);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">{copy.signInTitle}</h1>
        <p className="mt-2 text-sm leading-6 text-ink/70">{copy.signInDescription}</p>
      </div>
      <TextField
        label={copy.emailLabel}
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setMessage("");
        }}
        placeholder={copy.emailPlaceholder}
        error={errors.email}
      />
      <div className="grid gap-2">
        <TextField
          label={copy.passwordLabel}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setMessage("");
          }}
          placeholder={copy.passwordPlaceholder}
          error={errors.password}
        />
        <a
          href="/forgot-password"
          className="min-h-11 justify-self-end pt-3 text-sm font-semibold text-ink underline"
        >
          {copy.forgotPassword}
        </a>
      </div>
      <div className="rounded-xl border border-line bg-canvas/60 p-3">
        <label className="flex min-h-11 cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="keepSignedIn"
            checked={keepSignedIn}
            onChange={(event) => setKeepSignedIn(event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-line accent-brand-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
          />
          <span className="grid gap-1">
            <span className="text-sm font-semibold text-ink">{copy.keepMeSignedIn}</span>
            <span className="text-xs leading-5 text-ink/65">
              {copy.keepMeSignedInDescription}
            </span>
          </span>
        </label>
      </div>
      <Button type="submit" fullWidth loading={loading} disabled={serviceUnavailable}>
        {copy.signInAction}
      </Button>
      {message ? (
        <p
          role="alert"
          className="rounded-lg border border-warning bg-orange-50 p-3 text-sm leading-5 text-ink"
        >
          {message}
        </p>
      ) : null}
      {serviceUnavailable ? (
        <p
          role="status"
          className="rounded-lg border border-warning bg-orange-50 p-3 text-sm leading-5 text-ink"
        >
          {copy.authenticationUnavailable}
        </p>
      ) : null}
    </form>
  );
}
