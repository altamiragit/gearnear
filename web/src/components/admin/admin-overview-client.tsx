"use client";
import { useQuery } from "@tanstack/react-query";
import { Users, Package, CalendarCheck, AlertTriangle, DollarSign, TrendingUp } from "lucide-react";
import { getAdminStats, getAdminDisputes } from "@/lib/api/admin";
import type { UserSession } from "@/types/auth";
import Link from "next/link";

export function AdminOverviewClient({ user }: { user: UserSession }) {
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => getAdminStats(user.accessToken),
  });
  const { data: openDisputes } = useQuery({
    queryKey: ["admin-disputes-open"],
    queryFn: () => getAdminDisputes(user.accessToken, 1, "open"),
  });

  const statCards = [
    { icon: Users,         label: "Total users",     value: stats?.totalUsers ?? "—",     color: "bg-blue-50 text-blue-700",    href: "/admin/users" },
    { icon: TrendingUp,    label: "Suppliers",       value: stats?.totalSuppliers ?? "—", color: "bg-primary-50 text-primary-700", href: "/admin/users?role=supplier" },
    { icon: Package,       label: "Active listings", value: stats?.totalItems ?? "—",     color: "bg-green-50 text-green-700",  href: null },
    { icon: CalendarCheck, label: "Active bookings", value: stats?.activeBookings ?? "—", color: "bg-amber-50 text-amber-700",  href: null },
    { icon: AlertTriangle, label: "Open disputes",   value: stats?.openDisputes ?? "—",   color: stats?.openDisputes ? "bg-red-50 text-red-700" : "bg-neutral-50 text-neutral-600", href: "/admin/disputes" },
    { icon: DollarSign,    label: "Total revenue",   value: stats ? `$${stats.totalRevenue.toFixed(0)}` : "—", color: "bg-emerald-50 text-emerald-700", href: null },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">Platform overview</h1>
        <p className="mt-1 text-neutral-500">Real-time platform health and key metrics.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
        {statCards.map(({ icon: Icon, label, value, color, href }) => {
          const card = (
            <div className={`bg-white rounded-2xl p-5 border border-neutral-200 ${href ? "hover:border-primary-300 hover:shadow-sm transition-all cursor-pointer" : ""}`}>
              <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-display font-bold text-neutral-900">{value}</p>
              <p className="text-xs text-neutral-500 mt-1">{label}</p>
            </div>
          );
          return href ? <Link key={label} href={href}>{card}</Link> : <div key={label}>{card}</div>;
        })}
      </div>

      {/* Open disputes alert */}
      {(stats?.openDisputes ?? 0) > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <div>
              <p className="font-medium text-red-900">{stats!.openDisputes} open dispute{stats!.openDisputes !== 1 ? "s need" : " needs"} attention</p>
              <p className="text-sm text-red-700 mt-0.5">Review and resolve to maintain platform trust.</p>
            </div>
          </div>
          <Link href="/admin/disputes" className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 transition-colors">
            Review →
          </Link>
        </div>
      )}

      {/* Recent open disputes preview */}
      {openDisputes && openDisputes.items.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold text-neutral-900">Open disputes</h2>
            <Link href="/admin/disputes" className="text-sm text-primary-700 hover:underline">View all →</Link>
          </div>
          <div className="space-y-3">
            {openDisputes.items.slice(0, 5).map(d => (
              <div key={d.id} className="bg-white rounded-2xl border border-neutral-200 p-4 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs text-neutral-500">{d.bookingRef}</span>
                    <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">{d.status}</span>
                  </div>
                  <p className="text-sm text-neutral-700">{d.reason}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">Opened by {d.openedByName}</p>
                </div>
                <Link href="/admin/disputes" className="text-xs text-primary-700 hover:underline flex-shrink-0">Resolve →</Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {(!stats?.openDisputes) && (
        <div className="text-center py-16 bg-white rounded-2xl border border-neutral-200">
          <p className="text-4xl mb-3">✅</p>
          <p className="font-display font-semibold text-neutral-900">All clear</p>
          <p className="text-sm text-neutral-500 mt-1">No open disputes. Platform is healthy.</p>
        </div>
      )}
    </div>
  );
}
