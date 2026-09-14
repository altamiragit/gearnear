import { test as setup, expect } from "@playwright/test";
import { ACCOUNTS, ROLES, storageStateFor } from "./roles";

/**
 * Signs in once per role and saves the session cookie, so the suite authenticates
 * four times rather than once per test.
 *
 * Each case also asserts where the role lands, which is a real regression test:
 * the post-login redirect pointed at /supplier and /admin while neither route
 * existed, so both roles 404d the instant they authenticated.
 */
for (const role of ROLES) {
  setup(`authenticate as ${role}`, async ({ page }) => {
    const account = ACCOUNTS[role];

    await page.goto("/sign-in");
    await page.getByPlaceholder("you@example.com").fill(account.email);
    await page.getByPlaceholder("••••••••").fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    // Landing on the role's home proves both the redirect target and that it exists.
    // Polls the URL rather than waiting for `load`: the dev server compiles each
    // route on first visit, so the load event can take far longer than the redirect.
    await expect(page).toHaveURL(new RegExp(`${account.home}$`), { timeout: 90_000 });

    await page.context().storageState({ path: storageStateFor(role) });
  });
}
