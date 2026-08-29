"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DollarSign, TrendingUp, Clock, CheckCircle, PauseCircle, XCircle, Loader } from "lucide-react";
import { getPayouts, getSupplierEarnings } from "@/lib/api/supplier";
import type { UserSession } from "@/types/auth";

// Mirrors chk_payouts_status.
const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  pending:    { label: "Pending",    color: "bg-yellow-100 text-yellow-700", icon: Clock },
  processing: { label: "Processing", color: "bg-blue-100 text-blue-700",     icon: Loader },
  paid:       { label: "Paid",       color: "bg-green-100 text-green-700",   icon: CheckCircle },
  failed:     { label: "Failed",     color: "bg-red-100 text-red-600",       icon: XCircle },
  on_hold:    { label: "On hold",    color: "bg-orange-100 text-orange-700", icon: PauseCircle },
};

const money = (n: number) => `$${n.toFixed(2)}`;
const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function SupplierPayoutsClient({ user }: { user: UserSession }) {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["supplier-payouts", user.userId, page],
    queryFn: () => getPayouts(user.accessToken, page),
  });

  // Totals come from the server so they cover every payout, not just this page.
  const { data: earnings } = useQuery({
    queryKey: ["supplier-earnings", user.userId],
    queryFn: () => getSupplierEarnings(user.accessToken),
  });

  const payouts = data?.items ?? [];

  const cards = [
    { icon: DollarSign, label: "Total paid out", value: earnings ? money(earnings.paidTotal) : "—",    color: "bg-green-50 text-green-700" },
    { icon: Clock,      label: "Pending",        value: earnings ? money(earnings.pendingTotal) : "—", color: "bg-yellow-50 text-yellow-700" },
    { icon: TrendingUp, label: "Total payouts",  value: earnings?.payoutCount ?? "—",                  color: "bg-primary-50 text-primary-700" },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">Payouts</h1>
        <p className="mt-1 text-neutral-500">Your earnings and payout history.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        {cards.map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-white rounded-2xl p-5 border border-neutral-200">
            <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center mb-3`}>
              <Icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-display font-bold text-neutral-900">{value}</p>
            <p className="text-xs text-neutral-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {!isLoading && payouts.length === 0 && (
        <div className="bg-white rounded-2xl border border-neutral-200 p-8 text-center mb-6">
          <p className="text-5xl mb-4">💳</p>
          <p className="font-display font-semibold text-neutral-900 mb-2">Set up Stripe payouts</p>
          <p className="text-sm text-neutral-500 mb-5">Connect your bank account via Stripe to receive your earnings.</p>
          <button className="px-5 py-2.5 bg-primary-700 text-white rounded-xl text-sm font-medium hover:bg-primary-800 transition-colors">
            Connect Stripe →
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-neutral-200 p-5 h-20 animate-pulse" />
          ))}
        </div>
      ) : payouts.length > 0 && (
        <>
          <h2 className="text-lg font-display font-semibold text-neutral-900 mb-4">History</h2>
          <div className="space-y-3">
            {payouts.map(p => {
              const cfg = STATUS_CONFIG[p.status] ?? { label: p.status, color: "bg-neutral-100 text-neutral-600", icon: DollarSign };
              const Icon = cfg.icon;
              const when = p.paidAt
                ? `Paid ${shortDate(p.paidAt)}`
                : p.scheduledFor
                  ? `Scheduled ${shortDate(p.scheduledFor)}`
                  : "Not yet scheduled";

              return (
                <div key={p.id} className="bg-white rounded-2xl border border-neutral-200 p-5 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 ${cfg.color} rounded-xl flex items-center justify-center`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${cfg.color}`}>{cfg.label}</span>
                        <span className="text-xs text-neutral-400">{when}</span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {money(p.grossAmount)} gross &minus; {money(p.platformFee)} platform fee
                      </p>
                    </div>
                  </div>
                  <p className="font-display font-bold text-neutral-900 text-lg">{money(p.netAmount)}</p>
                </div>
              );
            })}
          </div>
          {data && data.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: data.totalPages }, (_, i) => i + 1).map(pg => (
                <button key={pg} onClick={() => setPage(pg)}
                  className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                    pg === page ? "bg-primary-700 text-white" : "border border-neutral-200 text-neutral-600 hover:border-primary-300"
                  }`}
                >{pg}</button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
