import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const SESSION_MODE_COOKIE = "predrive-session-mode";
const PERSISTENT_SESSION_SECONDS = 30 * 24 * 60 * 60;

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isHome = pathname === "/";
  const isSignIn = pathname === "/signin";
  const isAdminRoute = pathname.startsWith("/admin");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !key) {
    if (isAdminRoute) {
      return NextResponse.redirect(new URL("/signin?auth=unavailable", request.url));
    }
    return NextResponse.next();
  }

  const keepSignedIn =
    request.cookies.get(SESSION_MODE_COOKIE)?.value === "persistent";
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          const nextOptions = { ...options };
          delete nextOptions.maxAge;
          delete nextOptions.expires;
          const removing = value === "";

          response.cookies.set(name, value, {
            ...nextOptions,
            path: "/",
            sameSite: "lax",
            secure: request.nextUrl.protocol === "https:",
            ...(removing
              ? { maxAge: 0 }
              : keepSignedIn
                ? { maxAge: PERSISTENT_SESSION_SECONDS }
                : {}),
          });
        }
      },
    },
  });

  // Ask Supabase Auth to verify and refresh the session before routing.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  const authenticatedUser = authError ? null : user;

  // A returning school administrator who opens the site root or sign-in URL
  // should go straight to the dashboard. No client-side flash or manual sign-in.
  if (isHome || isSignIn) {
    if (authenticatedUser) {
      const { data: memberships, error: membershipError } = await supabase
        .from("school_memberships")
        .select("role,active")
        .eq("user_id", authenticatedUser.id)
        .eq("active", true);

      const isSchoolAdmin =
        !membershipError &&
        (memberships ?? []).some(
          (membership) =>
            membership.role === "school_admin" && membership.active === true,
        );

      if (isSchoolAdmin) {
        const dashboard = new URL("/admin", request.url);
        const redirect = NextResponse.redirect(dashboard);
        response.cookies.getAll().forEach((cookie) => {
          redirect.cookies.set(cookie);
        });
        return redirect;
      }
    }

    if (isHome) {
      const signIn = new URL("/signin", request.url);
      const redirect = NextResponse.redirect(signIn);
      response.cookies.getAll().forEach((cookie) => {
        redirect.cookies.set(cookie);
      });
      return redirect;
    }

    return response;
  }

  if (isAdminRoute) {
    if (!authenticatedUser) {
      const signInUrl = request.nextUrl.clone();
      signInUrl.pathname = "/signin";
      signInUrl.search = "";
      signInUrl.searchParams.set(
        "next",
        request.nextUrl.pathname + request.nextUrl.search,
      );
      const redirect = NextResponse.redirect(signInUrl);
      response.cookies.getAll().forEach((cookie) => {
        redirect.cookies.set(cookie);
      });
      return redirect;
    }

    const { data: memberships, error: membershipError } = await supabase
      .from("school_memberships")
      .select("role,active")
      .eq("user_id", authenticatedUser.id)
      .eq("active", true);

    const isSchoolAdmin =
      !membershipError &&
      (memberships ?? []).some(
        (membership) =>
          membership.role === "school_admin" && membership.active === true,
      );

    if (!isSchoolAdmin) {
      const denied = NextResponse.redirect(new URL("/403", request.url));
      response.cookies.getAll().forEach((cookie) => {
        denied.cookies.set(cookie);
      });
      return denied;
    }
  }

  return response;
}

export const config = {
  matcher: ["/", "/admin/:path*", "/signin"],
};
