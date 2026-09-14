import type { NextConfig } from "next";
import { loadEnvConfig } from "@next/env";

// next.config is evaluated BEFORE Next populates process.env from .env files, so
// reading NEXT_PUBLIC_API_URL here without this returns undefined — which silently
// produced an empty allow-list and left the photo crash below unfixed while looking
// fixed. @next/env is the loader Next itself uses, so this matches its precedence.
loadEnvConfig(process.cwd());

/**
 * The API serves uploaded listing photos from its own origin, as absolute URLs
 * (FileStorage:BaseUrl). next/image refuses any host not listed here and throws
 * rather than degrading, which takes the whole page down — so a supplier who
 * uploaded a photo crashed their own listings page.
 *
 * Derived from the API URL rather than hardcoded, because that host differs in
 * every environment and a literal localhost would have failed the same way in
 * production. Missing or unparseable is not fatal here: it only means no uploaded
 * photo renders, and failing the build over it would be worse.
 */
function apiImagePattern() {
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (!raw) return [];
  try {
    const { protocol, hostname, port } = new URL(raw);
    return [{
      protocol: protocol.replace(":", "") as "http" | "https",
      hostname,
      ...(port ? { port } : {}),
      pathname: "/uploads/**",
    }];
  } catch {
    return [];
  }
}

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
      ...apiImagePattern(),
    ],
    // Next 16 refuses to fetch images that resolve to a private IP, which is the
    // right default: the optimizer would otherwise be an SSRF probe into whatever
    // network the server sits on. In development the API really is on localhost,
    // and without this every uploaded photo is a broken image locally while being
    // fine in production — the kind of gap that gets debugged as a real defect.
    // Strictly development: in production the API has a public host and this off.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
};

export default nextConfig;
