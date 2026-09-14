import { NextResponse, type NextRequest } from "next/server";
import { getIronSession } from "iron-session";
import type { UserSession } from "@/types/auth";
import { sessionOptions } from "@/lib/auth/session";

/**
 * Optimistic route protection. Renamed from middleware.ts for Next 16, which
 * deprecated that file convention in favour of proxy.ts and a `proxy` export.
 *
 * This is NOT the enforcement layer. Every protected route lives inside a route
 * group whose layout re-checks the session and the role — see (supplier)/layout.tsx
 * and its siblings — and those layouts are what actually keep people out. Removing
 * this file leaves the app just as protected, which is how it should be: a check
 * that runs before the request reaches the page is a cheap way to skip rendering,
 * not something to rely on by itself.
 *
 * It does mean the role rules are written twice. Keep them in step, and when they
 * disagree the layout is the one that decides.
 */
// Deny-by-default cuts both ways: anything not listed here is sent to /sign-in even
// when a page exists for it. A new public page must be added, or it is invisible to
// signed-out visitors — which is how /privacy, /terms and /contact first appeared
// broken after they were written.
const PUBLIC_PATHS = [
  "/", "/sign-in", "/sign-up", "/browse", "/items",
  "/privacy", "/terms", "/contact",
];
const SUPPLIER_PATHS = ["/supplier"];
const DRIVER_PATHS = ["/driver"];
const ADMIN_PATHS = ["/admin"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public paths
  if (PUBLIC_PATHS.some(p => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.next();
  }

  // Allow API routes
  if (pathname.startsWith("/api/")) return NextResponse.next();

  const response = NextResponse.next();
  const session = await getIronSession<{ user?: UserSession }>(
    request,
    response,
    sessionOptions
  );

  const user = session.user;

  if (!user) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  // Role-based protection
  const isSupplierRoute = SUPPLIER_PATHS.some(p => pathname.startsWith(p));
  const isDriverRoute = DRIVER_PATHS.some(p => pathname.startsWith(p));
  const isAdminRoute = ADMIN_PATHS.some(p => pathname.startsWith(p));

  if (isSupplierRoute && user.role !== "supplier" && user.role !== "admin") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  if (isDriverRoute && user.role !== "driver" && user.role !== "admin") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  if (isAdminRoute && user.role !== "admin") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
