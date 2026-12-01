import {
  createBrowserClient,
  parseCookieHeader,
  serializeCookieHeader,
} from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | undefined;

const SESSION_MODE_COOKIE = "predrive-session-mode";
const PERSISTENT_SESSION_SECONDS = 30 * 24 * 60 * 60;

function isPersistentSession(): boolean {
  if (typeof document === "undefined") return false;
  return (
    parseCookieHeader(document.cookie).find(
      (cookie) => cookie.name === SESSION_MODE_COOKIE,
    )?.value === "persistent"
  );
}

/**
 * Selects the lifetime of the Supabase SSR cookies before authentication.
 * The preference is a non-secret cookie; credentials remain in Supabase's
 * chunked, SameSite=Lax cookies and are never written to localStorage.
 */
export function setWebSessionPersistence(keepSignedIn: boolean): void {
  if (typeof document === "undefined") {
    throw new Error("Session persistence can only be configured in a browser.");
  }

  const options = {
    path: "/",
    sameSite: "lax" as const,
    secure: window.location.protocol === "https:",
    ...(keepSignedIn ? { maxAge: PERSISTENT_SESSION_SECONDS } : {}),
  };

  document.cookie = serializeCookieHeader(
    SESSION_MODE_COOKIE,
    keepSignedIn ? "persistent" : "session",
    options,
  );
}

function getPublicConfiguration(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) {
    throw new Error("Supabase public configuration is missing for the web application.");
  }

  const parsed = new URL(url);
  const localDevelopment = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if (
    (parsed.protocol !== "https:" && !localDevelopment) ||
    (!parsed.hostname.endsWith(".supabase.co") && !localDevelopment) ||
    /service[_-]?role|secret/i.test(key)
  ) {
    throw new Error("The web application Supabase configuration is invalid.");
  }

  return { url, key };
}

/** Browser client uses secure, cookie-backed SSR session storage. */
export function getSupabaseBrowserClient(): SupabaseClient {
  if (typeof window === "undefined") {
    throw new Error("The Supabase browser client can only be created in a browser.");
  }

  if (!browserClient) {
    const { url, key } = getPublicConfiguration();
    browserClient = createBrowserClient(url, key, {
      cookieOptions: {
        path: "/",
        sameSite: "lax",
        secure: window.location.protocol === "https:",
      },
      cookies: {
        getAll() {
          return parseCookieHeader(document.cookie);
        },
        setAll(cookiesToSet) {
          const persistent = isPersistentSession();
          for (const { name, value, options } of cookiesToSet) {
            const nextOptions = { ...options };
            delete nextOptions.maxAge;
            delete nextOptions.expires;
            const removing = value === "";

            document.cookie = serializeCookieHeader(name, value, {
              ...nextOptions,
              path: "/",
              sameSite: "lax",
              secure: window.location.protocol === "https:",
              ...(removing
                ? { maxAge: 0 }
                : persistent
                  ? { maxAge: PERSISTENT_SESSION_SECONDS }
                  : {}),
            });
          }
        },
      },
    });
  }

  return browserClient;
}
