import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emits .next/standalone with only the dependencies actually used, which is what
  // the Dockerfile copies. Harmless for `next dev`.
  output: "standalone",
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
