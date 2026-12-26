const isLocalDevelopment = process.env.NODE_ENV !== "production";
const isVercelPreview = process.env.VERCEL_ENV === "preview";
const previewAccessExplicitlyEnabled =
  process.env.NEXT_PUBLIC_DEV_TOOLS === "true";

/**
 * Development-only workspace access.
 *
 * Local development remains convenient. Deployed access is enabled only on
 * Vercel Preview deployments when the explicit preview-only environment flag
 * is present. Production deployments can never enable this bypass.
 */
export const isDevPreviewEnabled =
  isLocalDevelopment ||
  (isVercelPreview && previewAccessExplicitlyEnabled);
