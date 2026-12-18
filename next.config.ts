import type { NextConfig } from "next";

// Fully static export: no server runtime, no API routes, no middleware.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
