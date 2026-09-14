import { test, expect, type Page } from "@playwright/test";
import { ROLES, ROUTES_BY_ROLE, PUBLIC_ROUTES, storageStateFor } from "./roles";

/**
 * Crawls every internal link the app renders and asserts each one resolves.
 *
 * Deliberately driven from the rendered DOM rather than a hand-written list: a list
 * only covers the routes somebody remembered, and the links that break are the ones
 * nobody thought about. Every nav item, card and call to action gets followed.
 */

/**
 * Collapses an href to the route that serves it, so /items/<uuid> and /items/<other>
 * are recognised as one route. Browse renders thirty item links; visiting all thirty
 * proves nothing beyond the first and is slow enough to hit the test timeout.
 */
function routeShape(href: string): string {
  return href
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "/:id")
    .replace(/\/\d+/g, "/:n");
}

/** One representative internal href per distinct route on the current page. */
async function internalLinks(page: Page): Promise<string[]> {
  const hrefs = await page.locator("a[href]").evaluateAll(anchors =>
    anchors.map(a => a.getAttribute("href") ?? ""),
  );

  const byShape = new Map<string, string>();
  for (const raw of hrefs) {
    if (!raw.startsWith("/")) continue;              // external, anchor or mailto
    if (raw.startsWith("/api/")) continue;           // logout and friends, not pages
    if (raw.startsWith("/_next")) continue;

    const href = raw.split("#")[0].replace(/\/$/, "") || "/";
    const shape = routeShape(href);
    if (!byShape.has(shape)) byShape.set(shape, href);
  }
  return [...byShape.values()];
}

/**
 * Requests the link rather than navigating to it. Whether a link resolves is an HTTP
 * question, and rendering every destination made these tests slow enough to time out
 * on pages with many links. That the destination renders is asserted by routes.spec.
 *
 * page.request shares the browser context's cookies, so the session still applies.
 */
async function assertResolves(page: Page, href: string, from: string) {
  const response = await page.request.get(href, { maxRedirects: 5 });

  // Status only. Not the body: Next bundles its not-found component into every
  // page's HTML, so searching raw markup for 404 text flags working pages. App
  // Router's notFound() answers with a real 404 status, which this catches.
  expect(response.status(), `${href} (linked from ${from}) returned ${response.status()}`)
    .toBeLessThan(400);
}

test.describe("public links resolve", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const from of PUBLIC_ROUTES) {
    test(`links on ${from}`, async ({ page }) => {
      await page.goto(from, { waitUntil: "domcontentloaded" });

      // Content on some pages arrives from the API after hydration, so wait for a
      // link to exist rather than reading the DOM the instant it is parsed.
      await expect(page.locator("a[href]").first()).toBeAttached({ timeout: 30_000 });

      const links = await internalLinks(page);
      expect(links.length, `${from} rendered no internal links`).toBeGreaterThan(0);

      for (const href of links) {
        await assertResolves(page, href, from);
      }
    });
  }
});

for (const role of ROLES) {
  test.describe(`${role} links resolve`, () => {
    test.use({ storageState: storageStateFor(role) });

    for (const from of ROUTES_BY_ROLE[role]) {
      test(`links on ${from} as ${role}`, async ({ page }) => {
        await page.goto(from, { waitUntil: "domcontentloaded" });
        const links = await internalLinks(page);

        for (const href of links) {
          await assertResolves(page, href, from);
        }
      });
    }
  });
}
