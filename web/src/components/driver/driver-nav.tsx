"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PackageCheck, Navigation, LogOut } from "lucide-react";
import type { UserSession } from "@/types/auth";

const NAV = [
  { href: "/driver/deliveries", label: "Deliveries", icon: PackageCheck },
  { href: "/driver/location",   label: "Location",   icon: Navigation },
];

export function DriverNav({ user }: { user: UserSession }) {
  const pathname = usePathname();

  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-white border-b border-neutral-200 h-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/driver/deliveries" className="font-display font-bold text-xl text-primary-700">
            GearNear
          </Link>
          <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full">
            Driver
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

      {/* Mobile bottom tab bar — drivers are on their phones */}
      <nav className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t border-neutral-200 flex">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition-colors ${
                active ? "text-primary-700" : "text-neutral-500"
              }`}
            >
              <Icon className="w-5 h-5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
