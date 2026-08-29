"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, CalendarCheck, Truck, DollarSign, LogOut } from "lucide-react";
import type { UserSession } from "@/types/auth";

const NAV = [
  { href: "/supplier/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/supplier/listings",  label: "Listings",  icon: Package },
  { href: "/supplier/bookings",  label: "Bookings",  icon: CalendarCheck },
  { href: "/supplier/slots",     label: "Slots",     icon: Truck },
  { href: "/supplier/payouts",   label: "Payouts",   icon: DollarSign },
];

export function SupplierNav({ user }: { user: UserSession }) {
  const pathname = usePathname();

  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-white border-b border-neutral-200 h-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="font-display font-bold text-xl text-primary-700">
            GearNear
          </Link>
          <span className="text-xs font-medium bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full">
            Supplier
          </span>
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary-50 text-primary-700"
                      : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-neutral-600 hidden sm:block">{user.fullName}</span>
          <a
            href="/api/auth/logout"
            className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign out</span>
          </a>
        </div>
      </div>
    </header>
  );
}
