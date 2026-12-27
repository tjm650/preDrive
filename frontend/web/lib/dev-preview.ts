const isLocalDevelopment = process.env.NODE_ENV !== "production";

/**
 * Development-only workspace access.
 *
 * NEXT_PUBLIC_DEV_TOOLS is configured only for the isolated
 * development/auth-suspended Vercel Preview deployment. It is intentionally
 * read directly by both server and browser bundles so the initial render and
 * client-side session guard cannot disagree.
 *
 * Production deployments do not receive this preview-scoped variable and
 * continue to require Supabase authentication.
 */
export const isDevPreviewEnabled =
  isLocalDevelopment || process.env.NEXT_PUBLIC_DEV_TOOLS === "true";
