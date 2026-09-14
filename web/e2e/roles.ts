/**
 * The demo accounts the suite signs in as, and where each role is expected to land.
 *
 * Emails live here; passwords come from the environment, so no credential sits in a
 * file that is published. Copy web/.env.example to .env.local and fill in the
 * E2E_PASSWORD_* values, or export them in the shell before running the suite.
 *
 * The accounts must exist in the database. Seeded by db/migrations (015, 020) except
 * the admin, which cannot be self-registered and is created directly — see CLAUDE.md.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} is not set. The e2e suite needs the demo account passwords; ` +
      `see web/.env.example.`,
    );
  }
  return value;
}

export const ACCOUNTS = {
  renter: {
    email: "renter@test.com",
    get password() { return required("E2E_PASSWORD_RENTER"); },
    home: "/dashboard",
  },
  supplier: {
    email: "deskdrop.london@example.com",
    get password() { return required("E2E_PASSWORD_SUPPLIER"); },
    home: "/supplier/dashboard",
  },
  driver: {
    email: "driver@test.com",
    get password() { return required("E2E_PASSWORD_DRIVER"); },
    home: "/driver/deliveries",
  },
  admin: {
    email: "admin@test.com",
    get password() { return required("E2E_PASSWORD_ADMIN"); },
    home: "/admin/overview",
  },
} as const;

export type RoleName = keyof typeof ACCOUNTS;

export const ROLES = Object.keys(ACCOUNTS) as RoleName[];

export const storageStateFor = (role: RoleName) => `e2e/.auth/${role}.json`;

/**
 * Routes reachable without signing in.
 *
 * The policy pages are listed because the proxy denies by default: a public page
 * that nobody adds to its allow-list exists, renders locally, and still bounces
 * every signed-out visitor to /sign-in.
 */
export const PUBLIC_ROUTES = [
  "/", "/browse", "/sign-in", "/sign-up",
  "/privacy", "/terms", "/contact",
];

/**
 * Routes that must bounce a signed-out visitor to /sign-in.
 *
 * One per protected area. These exist to catch the proxy not running at all — a
 * failure that breaks no page and shows no error, it just quietly makes the whole
 * app public. Role-to-role checks in FORBIDDEN_BY_ROLE would not notice, because
 * with no proxy every role reaches everything and the redirect assertions are the
 * only thing that fails.
 */
export const PROTECTED_ROUTES = [
  "/dashboard",
  "/supplier/dashboard",
  "/driver/deliveries",
  "/admin/overview",
];

/** Routes each role must be able to open. */
export const ROUTES_BY_ROLE: Record<RoleName, string[]> = {
  renter: ["/dashboard"],
  // /supplier and /admin are index redirects. They are listed deliberately: both
  // were missing, so every supplier and admin hit a 404 straight after signing in.
  supplier: [
    "/supplier",
    "/supplier/dashboard",
    "/supplier/listings",
    "/supplier/bookings",
    "/supplier/slots",
    "/supplier/payouts",
  ],
  driver: ["/driver", "/driver/deliveries", "/driver/location"],
  admin: [
    "/admin",
    "/admin/overview",
    "/admin/users",
    "/admin/disputes",
    "/admin/flags",
    "/admin/audit",
  ],
};

/** Routes a role must NOT be able to reach. */
export const FORBIDDEN_BY_ROLE: Record<RoleName, string[]> = {
  renter: ["/supplier/dashboard", "/admin/overview", "/driver/deliveries"],
  supplier: ["/admin/overview", "/driver/deliveries"],
  driver: ["/admin/overview", "/supplier/dashboard"],
  admin: [],
};
