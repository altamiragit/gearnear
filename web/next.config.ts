import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output is for the container image only — the Dockerfile sets
  // BUILD_STANDALONE and copies .next/standalone. It is deliberately off otherwise,
  // because `next start` does not serve a standalone build and warns as much, which
  // is how the e2e suite ended up running against a half-working server.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
