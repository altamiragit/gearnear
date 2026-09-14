"use client";
import Link from "next/link";
import { MapPin, ShoppingBag, Calendar, LogOut } from "lucide-react";
import type { UserSession } from "@/types/auth";

export function RenterNav({ user }: { user: UserSession }) {
  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-white border-b border-neutral-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-700 rounded-lg flex items-center justify-center">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-primary-900">GearNear</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/browse" className="flex items-center gap-1.5 text-sm text-neutral-600 hover:text-primary-700 transition-colors">
            <ShoppingBag className="w-4 h-4" /> Browse
          </Link>
          <Link href="/dashboard" className="flex items-center gap-1.5 text-sm text-neutral-600 hover:text-primary-700 transition-colors">
            <Calendar className="w-4 h-4" /> My Bookings
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <span className="text-sm text-neutral-500 hidden md:block">{user.fullName}</span>
          <button onClick={handleLogout} className="p-2 text-neutral-400 hover:text-red-500 transition-colors">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-neutral-100 flex">
        {[
          { href: "/browse", icon: ShoppingBag, label: "Browse" },
          { href: "/dashboard", icon: Calendar, label: "Bookings" },
          // A Profile tab pointed at /profile, which has never existed — on a phone
          // that was a 404 on one of three tabs. Restore it with the page.
        ].map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href} className="flex-1 flex flex-col items-center py-3 text-neutral-400 hover:text-primary-700 transition-colors">
            <Icon className="w-5 h-5" />
            <span className="text-xs mt-1">{label}</span>
          </Link>
        ))}
      </nav>
    </header>
  );
}
