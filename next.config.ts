import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static GTFS lookups are read from disk at runtime by the API routes.
  outputFileTracingIncludes: {
    "/api/**/*": ["./src/generated/**/*"],
    "/": ["./src/generated/**/*"],
  },
};

export default nextConfig;
