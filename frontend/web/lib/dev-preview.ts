export const isDevPreviewEnabled =
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_DEV_TOOLS !== "false";
