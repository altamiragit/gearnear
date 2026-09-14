import { test, expect, type Page } from "@playwright/test";
import { ROLES, ROUTES_BY_ROLE, PUBLIC_ROUTES, storageStateFor } from "./roles";

/**
 * Crawls every internal link the app renders and asserts each one resolves.
 *
 * Deliberately driven from the rendered DOM rather than a hand-written list: a list
 * only covers the routes somebody remembered, and the links that break are the ones
 * nobody thought about. Every nav item, card and call to action gets followed.
 */

/** Internal, navigable hrefs on the current page, normalised and deduped. */
async function internalLinks(page: Page): Promise<string[]> {
  const hrefs = await page.locator("a[href]").evaluateAll(anchors =>
    anchors.map(a => a.getAttribute("href") ?? ""),
  );

  const seen = new Set<string>();
  for (const href of hrefs) {
    if (!href.startsWith("/")) continue;             // external, anchor or mailto
    if (href.startsWith("/api/")) continue;          // logout and friends, not pages
    if (href.startsWith("/_next")) continue;
    seen.add(href.split("#")[0].replace(/\/$/, "") || "/");
  }
  return [...seen];
}

async function assertResolves(page: Page, href: string, from: string) {
  const response = await page.goto(href, { waitUntil: "domcontentloaded" });

  expect(response?.status(), `${href} (linked from ${from}) returned ${response?.status()}`)
    .toBeLessThan(400);

  const body = await page.locator("body").innerText();
  expect(body, `${href} (linked from ${from}) is a 404`)
    .not.toContain("This page could not be found");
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
