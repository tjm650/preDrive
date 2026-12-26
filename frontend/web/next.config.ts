import { resolve } from "node:path";
import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@predrive/shared"],
  outputFileTracingRoot: resolve(process.cwd(), "../.."),
};
export default nextConfig;
