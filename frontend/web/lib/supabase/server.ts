import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { NextApiRequest, NextApiResponse } from "next";

const SESSION_MODE_COOKIE = "predrive-session-mode";
const PERSISTENT_SESSION_SECONDS = 30 * 24 * 60 * 60;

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

/**
 * Pages Router server client. Session cookies follow the same browser-session
 * or 30-day persistence choice as the browser client. All reads retain the
 * user's JWT and remain subject to Supabase RLS.
 */
export function createSupabaseServerClient(
  request: NextApiRequest,
  response: NextApiResponse,
): SupabaseClient {
  const { url, key } = getPublicConfiguration();
  const keepSignedIn =
    parseCookieHeader(request.headers.cookie ?? "").find(
      (cookie) => cookie.name === SESSION_MODE_COOKIE,
    )?.value === "persistent";

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.cookie ?? "");
      },
      setAll(cookiesToSet) {
        const current = response.getHeader("Set-Cookie");
        const existing = Array.isArray(current)
          ? current.map(String)
          : current
            ? [String(current)]
            : [];
        const next = cookiesToSet.map(({ name, value, options }) => {
          const nextOptions = { ...options };
          delete nextOptions.maxAge;
          delete nextOptions.expires;
          const removing = value === "";

          return serializeCookieHeader(name, value, {
            ...nextOptions,
            path: "/",
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            ...(removing
              ? { maxAge: 0 }
              : keepSignedIn
                ? { maxAge: PERSISTENT_SESSION_SECONDS }
                : {}),
          });
        });
        response.setHeader("Set-Cookie", [...existing, ...next]);
      },
    },
  });
}
