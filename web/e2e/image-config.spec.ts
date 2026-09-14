import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";

/**
 * Guards the next/image host allow-list, as the built server actually resolved it.
 *
 * The API serves uploaded listing photos as absolute URLs on its own origin.
 * next/image rejects any host missing from remotePatterns by throwing rather than
 * degrading, so the first photo a supplier uploaded took down their whole listings
 * page — the most important thing a new supplier does, broken, while a 52-test
 * suite stayed green.
 *
 * Read from the build output, not from next.config and not from the optimizer,
 * because neither can answer this:
 *
 *   - Importing next.config here is circular. The pattern is derived from
 *     NEXT_PUBLIC_API_URL and the assertion would read the same variable, so the
 *     two always agree — it passes even pointed at a host nothing allows.
 *   - Asking the optimizer cannot distinguish the failure. It refuses unlisted
 *     hosts AND hosts resolving to a private IP with byte-identical 400s, so
 *     against a localhost API the allow-list is invisible from outside.
 *
 * required-server-files.json is what the server itself loads, resolved at build
 * time in the build's own environment. That independence is the point: the real
 * defect here was next.config reading NEXT_PUBLIC_API_URL before Next had
 * populated it, yielding an empty allow-list while every local check looked fine.
 */
const BUILD_CONFIG = ".next/required-server-files.json";

test.describe("next/image configuration", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  function builtImageConfig() {
    if (!existsSync(BUILD_CONFIG)) return null;
    return JSON.parse(readFileSync(BUILD_CONFIG, "utf8"))?.config?.images ?? null;
  }

  test("the API host is allow-listed for uploaded photos", () => {
    const images = builtImageConfig();
    test.skip(!images, "No production build present (E2E_USE_DEV runs against next dev).");

    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    expect(apiUrl, "NEXT_PUBLIC_API_URL is not set; see web/.env.example").toBeTruthy();

    const { protocol, hostname, port } = new URL(apiUrl!);
    const patterns: Array<Record<string, string>> = images.remotePatterns ?? [];

    const match = patterns.find(
      p =>
        p.hostname === hostname &&
        (!p.protocol || p.protocol === protocol.replace(":", "")) &&
        (!p.port || p.port === port),
    );

    expect(
      match,
      `The built server allows ${JSON.stringify(patterns.map(p => p.hostname))} but ` +
      `not ${apiUrl}. Every uploaded listing photo renders through next/image, so ` +
      `without that entry each one crashes the page showing it. It is derived from ` +
      `NEXT_PUBLIC_API_URL in next.config.ts — check the variable is set at BUILD time.`,
    ).toBeTruthy();
  });

  test("localhost image fetching is never enabled in a production build", () => {
    const images = builtImageConfig();
    test.skip(!images, "No production build present (E2E_USE_DEV runs against next dev).");

    // Development turns this on because the API genuinely is on localhost there.
    // Left on in a production build it makes the image optimizer an SSRF probe
    // into whatever private network the server can reach.
    expect(
      images.dangerouslyAllowLocalIP,
      "dangerouslyAllowLocalIP is enabled in a production build.",
    ).toBeFalsy();
  });
});
