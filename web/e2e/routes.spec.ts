import { test, expect, type Page } from "@playwright/test";
import {
  ROLES,
  ROUTES_BY_ROLE,
  FORBIDDEN_BY_ROLE,
  PUBLIC_ROUTES,
  PROTECTED_ROUTES,
  storageStateFor,
} from "./roles";

/**
 * Every route, opened as every role, asserting it actually renders.
 *
 * This is the cheapest test in the suite and would have caught two shipped bugs:
 * /supplier and /admin had no page at all, and /items/[id] returned notFound()
 * for every item because params was read synchronously.
 */

/** Fails on a 404 page, a server error, or Next's dev error overlay. */
async function expectRenders(page: Page, route: string) {
  const response = await page.goto(route, { waitUntil: "domcontentloaded" });

  // A redirect (index pages, middleware) is fine; the final status is what matters.
  expect(response?.status(), `${route} returned ${response?.status()}`).toBeLessThan(400);

  const body = await page.locator("body").innerText();
  expect(body, `${route} rendered Next's 404`).not.toContain("This page could not be found");
  expect(body, `${route} rendered a server error`).not.toContain("Internal Server Error");

  // Next renders uncaught render errors into a dialog in dev. Match the dialog
  // specifically — `nextjs-portal` also wraps the Dev Tools button, which is on
  // every page in development and is not an error.
  const errorDialog = page.locator("[data-nextjs-dialog], [data-nextjs-error-overlay]");
  expect(await errorDialog.count(), `${route} raised a Next error overlay`).toBe(0);
}

test.describe("public routes", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const route of PUBLIC_ROUTES) {
    test(`${route} renders signed out`, async ({ page }) => {
      await expectRenders(page, route);
    });
  }

  for (const route of PROTECTED_ROUTES) {
    test(`${route} is closed to a signed-out visitor`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/\/sign-in/);
    });
  }

  /**
   * The only assertion in the suite that proves src/proxy.ts runs.
   *
   * The tests above pass with the proxy deleted, because each route group's layout
   * performs the same check — verified by deleting it and watching them stay green.
   * A path with no page behind it is the one case the layouts cannot cover: the
   * proxy is deny-by-default, so it redirects, and without it Next answers 404.
   *
   * Worth keeping for what it protects: deny-by-default means a protected route
   * added tomorrow is closed before anyone remembers to list it anywhere.
   */
  test("the proxy is running and denies unknown paths by default", async ({ page }) => {
    const response = await page.goto("/not-a-real-route", { waitUntil: "domcontentloaded" });
    expect(response?.status(), "expected a redirect, not a 404 — has src/proxy.ts stopped running?")
      .toBeLessThan(400);
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("an item page renders from a real catalogue id", async ({ page }) => {
    await page.goto("/browse", { waitUntil: "domcontentloaded" });
    // The catalogue is fetched client-side, so the cards appear after hydration.
    const firstItem = page.locator('a[href^="/items/"]').first();
    await expect(firstItem).toBeAttached({ timeout: 45_000 });

    const href = await firstItem.getAttribute("href");
    expect(href).toBeTruthy();
    await expectRenders(page, href!);

    // notFound() renders a 404 body with a 200 in dev, so assert real content too.
    await expect(page.getByRole("button", { name: /reserve|select dates/i })).toBeVisible();
  });
});

for (const role of ROLES) {
  test.describe(`${role} routes`, () => {
    test.use({ storageState: storageStateFor(role) });

    for (const route of ROUTES_BY_ROLE[role]) {
      test(`${role} can open ${route}`, async ({ page }) => {
        await expectRenders(page, route);
      });
    }

    for (const route of FORBIDDEN_BY_ROLE[role]) {
      test(`${role} is kept out of ${route}`, async ({ page }) => {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        // Blocked means redirected away, not shown the page.
        expect(page.url(), `${role} reached ${route}`).not.toContain(route);
      });
    }
  });
}
