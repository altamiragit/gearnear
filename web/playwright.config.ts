import { defineConfig, devices } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";

// Next loads .env.local itself; Playwright does not. Read it here so the demo
// account passwords can live there rather than in source.
for (const file of [".env.local", ".env"]) {
  if (!existsSync(file)) continue;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}

/**
 * These tests drive the real app against the real API and database.
 *
 * The API must already be running on :5045 — Playwright starts the Next dev
 * server but not the .NET host:
 *   cd src/GearNear.Api && dotnet run --launch-profile http
 *
 * Auth state is captured once per role by e2e/auth.setup.ts and reused, so the
 * suite signs in four times rather than once per test.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,

  // Capped deliberately, not left to default to half the CPU count. Everything here
  // contends for one Next process and one API, so past a handful of browsers the
  // extra parallelism only adds queueing — on a 20-core machine the default of 10
  // workers timed out eight link tests that pass comfortably at 4.
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? "github" : [["list"], ["html", { open: "never" }]],

  timeout: 60_000,
  expect: { timeout: 15_000 },

  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    navigationTimeout: 45_000,
    actionTimeout: 15_000,
  },

  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/, use: { channel: "chrome" } },
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Drives the locally installed Chrome rather than Playwright's own build.
        // Downloading the pinned browser fails on this machine; CI should drop this
        // line and run `npx playwright install chromium` for a reproducible version.
        channel: "chrome",
      },
      dependencies: ["setup"],
    },
  ],

  // Runs against a production build, not the dev server. The dev server compiles
  // each route on first request, which is slow and — under parallel workers —
  // returns 500s that are artefacts of compilation rather than real defects.
  // Set E2E_USE_DEV=1 to point at an already-running dev server instead.
  webServer: {
    command: process.env.E2E_USE_DEV ? "npm run dev" : "npm run build && npm run start",
    url: "http://localhost:3000",
    reuseExistingServer: !!process.env.E2E_USE_DEV,
    timeout: 300_000,
  },
});
