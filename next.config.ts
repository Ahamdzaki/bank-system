import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig = (phase: string): NextConfig => ({
  reactCompiler: true,
  // Keep production build output separate from the dev .next directory.
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next" : "build",
});

export default nextConfig;
