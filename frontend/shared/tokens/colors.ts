export const colors = {
  ink: "#111827",
  orange: "#F97316",
  blue: "#2563EB",
  canvas: "#F8FAFC",
  surface: "#FFFFFF",
  line: "#E2E8F0",
  success: "#16804A",
  danger: "#B42318",
  warning: "#B45309",
  info: "#2563EB",
} as const;
export type PreDriveColor = keyof typeof colors;
