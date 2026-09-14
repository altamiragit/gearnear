"use client";
import { useQuery } from "@tanstack/react-query";
import { Package, CalendarCheck, DollarSign, Star, TrendingUp, Clock } from "lucide-react";
import { getSupplierStats, getSupplierBookings } from "@/lib/api/supplier";
import type { UserSession } from "@/types/auth";
import Link from "next/link";

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending_confirmation: { label: "Pending",   color: "bg-yellow-100 text-yellow-700" },
  confirmed:            { label: "Confirmed", color: "bg-blue-100 text-blue-700" },
  active:               { label: "Active",    color: "bg-green-100 text-green-700" },
  completed:            { label: "Completed", color: "bg-primary-100 text-primary-700" },
  cancelled:            { label: "Cancelled", color: "bg-red-100 text-red-600" },
};

export function SupplierDashboardClient({ user }: { user: UserSession }) {
  const { data: stats } = useQuery({
    queryKey: ["supplier-stats", user.userId],
    queryFn: () => getSupplierStats(user.accessToken),
  });

  const { data: bookingsPage } = useQuery({
    queryKey: ["supplier-bookings-recent", user.userId],
    queryFn: () => getSupplierBookings(user.accessToken, 1),
  });

  const recent = bookingsPage?.items.slice(0, 5) ?? [];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">
          Welcome back, {user.fullName.split(" ")[0]}
        </h1>
        <p className="mt-1 text-neutral-500">Here&apos;s your supplier overview.</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-10">
        {[
          { icon: Package,      label: "Active listings",   value: stats?.activeListings ?? "—",       color: "bg-primary-50 text-primary-700" },
          { icon: Clock,        label: "Pending bookings",  value: stats?.pendingBookings ?? "—",       color: "bg-yellow-50 text-yellow-700" },
          { icon: CalendarCheck,label: "Active bookings",   value: stats?.activeBookings ?? "—",        color: "bg-blue-50 text-blue-700" },
          { icon: DollarSign,   label: "This month",        value: stats ? `$${stats.monthRevenue.toFixed(0)}` : "—", color: "bg-green-50 text-green-700" },
          { icon: TrendingUp,   label: "Total revenue",     value: stats ? `$${stats.totalRevenue.toFixed(0)}` : "—", color: "bg-emerald-50 text-emerald-700" },
          { icon: Star,         label: "Avg rating",        value: stats?.avgRating?.toFixed(1) ?? "—", color: "bg-amber-50 text-amber-700" },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-white rounded-2xl p-5 border border-neutral-200">
            <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center mb-3`}>
              <Icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-display font-bold text-neutral-900">{value}</p>
            <p className="text-xs text-neutral-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[
          // The create form is inline on the listings page; /supplier/listings/new 404d.
          { href: "/supplier/listings",     label: "Add listing",     emoji: "➕" },
          { href: "/supplier/bookings",     label: "View bookings",   emoji: "📋" },
          { href: "/supplier/slots",        label: "Set availability",emoji: "🗓️" },
          { href: "/supplier/payouts",      label: "View payouts",    emoji: "💰" },
        ].map(({ href, label, emoji }) => (
          <Link key={href} href={href}
            className="bg-white rounded-2xl p-5 border border-neutral-200 hover:border-primary-300 hover:shadow-sm transition-all text-center group"
          >
            <span className="text-3xl">{emoji}</span>
            <p className="mt-2 text-sm font-medium text-neutral-700 group-hover:text-primary-700">{label}</p>
          </Link>
        ))}
      </div>

      {/* Recent bookings */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-display font-semibold text-neutral-900">Recent bookings</h2>
          <Link href="/supplier/bookings" className="text-sm text-primary-700 hover:underline">View all →</Link>
        </div>
        {recent.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-neutral-200">
            <p className="text-4xl mb-3">📭</p>
            <p className="font-display font-semibold text-neutral-900">No bookings yet</p>
            <p className="text-sm text-neutral-500 mt-1">Share your listings to get your first booking.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recent.map(b => {
              const cfg = STATUS_CONFIG[b.status] ?? { label: b.status, color: "bg-neutral-100 text-neutral-600" };
              return (
                <div key={b.bookingId} className="bg-white rounded-2xl border border-neutral-200 p-5 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-mono text-sm font-medium text-neutral-700">{b.bookingRef}</span>
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${cfg.color}`}>{cfg.label}</span>
                    </div>
                    <p className="text-sm text-neutral-600">{b.itemTitle}</p>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {b.renterName} · {b.rentalStart} → {b.rentalEnd}
                    </p>
                  </div>
                  <p className="font-display font-bold text-neutral-900">${b.totalAmount.toFixed(2)}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
