/**
 * Where each role lands after signing in or registering.
 *
 * Single source of truth on purpose: this map was previously copied into four
 * places (sign-in and sign-up, each with an email and an OAuth path), and two of
 * its destinations pointed at routes that did not exist, so every supplier and
 * every admin hit a 404 immediately after authenticating.
 *
 * Every value here must resolve to a real route. /supplier and /admin are index
 * pages that redirect onward to the dashboard and overview respectively.
 */
export const ROLE_HOME: Record<string, string> = {
  renter: "/dashboard",
  supplier: "/supplier",
  driver: "/driver",
  admin: "/admin",
};

/** Falls back to the renter dashboard for an unknown or missing role. */
export function homeForRole(role: string | null | undefined): string {
  return (role && ROLE_HOME[role]) || "/dashboard";
}
