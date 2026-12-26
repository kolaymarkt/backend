// apps/dispatch/next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @grocery/shared ships raw .ts (no build step) — Next must compile it.
  // Turbopack transpiles workspace packages automatically, but the explicit
  // entry is required for some setups and harmless otherwise.
  transpilePackages: ["@grocery/shared"],
};

export default nextConfig;
