import { NextResponse, type NextRequest } from "next/server";
import { getIronSession } from "iron-session";
import type { UserSession } from "@/types/auth";
import { sessionOptions } from "@/lib/auth/session";

const PUBLIC_PATHS = ["/", "/sign-in", "/sign-up", "/browse", "/items"];
const SUPPLIER_PATHS = ["/supplier"];
const DRIVER_PATHS = ["/driver"];
const ADMIN_PATHS = ["/admin"];

export async function middleware(request: NextRequest) {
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
