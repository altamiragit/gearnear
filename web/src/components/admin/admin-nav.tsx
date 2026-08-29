"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, AlertTriangle, Flag, ScrollText, LogOut } from "lucide-react";
import type { UserSession } from "@/types/auth";

const NAV = [
  { href: "/admin/overview",  label: "Overview",  icon: LayoutDashboard },
  { href: "/admin/users",     label: "Users",     icon: Users },
  { href: "/admin/disputes",  label: "Disputes",  icon: AlertTriangle },
  { href: "/admin/flags",     label: "Flags",     icon: Flag },
  { href: "/admin/audit",     label: "Audit log", icon: ScrollText },
];

export function AdminNav({ user }: { user: UserSession }) {
  const pathname = usePathname();
  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-neutral-900 border-b border-neutral-800 h-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="font-display font-bold text-xl text-white">GearNear</Link>
          <span className="text-xs font-medium bg-red-500 text-white px-2.5 py-1 rounded-full">Admin</span>
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <Link key={href} href={href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active ? "bg-white/10 text-white" : "text-neutral-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-4 h-4" />{label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-neutral-400 hidden sm:block">{user.fullName}</span>
          <a href="/api/auth/logout"
            className="flex items-center gap-1.5 text-sm text-neutral-400 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </a>
        </div>
      </div>
    </header>
  );
}
