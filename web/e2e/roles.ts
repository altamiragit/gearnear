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

/** Routes reachable without signing in. */
export const PUBLIC_ROUTES = ["/", "/browse", "/sign-in", "/sign-up"];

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
