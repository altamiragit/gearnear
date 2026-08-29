"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Calendar, Package, Star, Clock, X } from "lucide-react";
import { getRenterBookings, cancelBooking } from "@/lib/api/booking";
import type { BookingSummary } from "@/lib/api/booking";
import type { UserSession } from "@/types/auth";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import { toast } from "sonner";

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  draft:            { label: "Draft",            color: "bg-neutral-100 text-neutral-600" },
  pending_payment:  { label: "Pending Payment",  color: "bg-yellow-100 text-yellow-700" },
  confirmed:        { label: "Confirmed",        color: "bg-blue-100 text-blue-700" },
  active:           { label: "Active",           color: "bg-green-100 text-green-700" },
  completed:        { label: "Completed",        color: "bg-primary-100 text-primary-700" },
  cancelled:        { label: "Cancelled",        color: "bg-red-100 text-red-600" },
  in_transit:       { label: "In Transit",       color: "bg-amber-100 text-amber-700" },
};

const CANCELLABLE = new Set(["draft", "confirmed", "pending_payment"]);

export function DashboardClient({ user }: { user: UserSession }) {
  const qc = useQueryClient();
  const [cancelTarget, setCancelTarget] = useState<BookingSummary | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["renter-bookings", user.userId],
    queryFn: () => getRenterBookings(user.userId, user.accessToken, 1, 10),
  });

  const cancel = useMutation({
    mutationFn: () => cancelBooking(cancelTarget!.bookingId, cancelReason || "Cancelled by renter", user.accessToken),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["renter-bookings"] });
      toast.success("Booking cancelled.");
      setCancelTarget(null);
      setCancelReason("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const bookings = data?.items ?? [];
  const active = bookings.filter(b => ["confirmed", "active", "in_transit"].includes(b.status));
  const upcoming = bookings.filter(b => b.status === "confirmed");

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">
          Welcome back, {user.fullName.split(" ")[0]} 👋
        </h1>
        <p className="mt-1 text-neutral-500">Here&apos;s what&apos;s happening with your gear rentals.</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[
          { icon: Package, label: "Total bookings", value: data?.totalCount ?? 0, color: "bg-primary-50 text-primary-700" },
          { icon: Calendar, label: "Active rentals", value: active.length, color: "bg-green-50 text-green-700" },
          { icon: Clock, label: "Upcoming", value: upcoming.length, color: "bg-blue-50 text-blue-700" },
          { icon: Star, label: "Reviews given", value: 0, color: "bg-amber-50 text-amber-700" },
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

      {/* Bookings list */}
      <div>
        <h2 className="text-lg font-display font-semibold text-neutral-900 mb-4">Your bookings</h2>
        {isLoading ? (
          <div className="grid gap-4">{Array.from({length: 3}).map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-neutral-200">
            <p className="text-4xl mb-4">📦</p>
            <p className="font-display font-semibold text-neutral-900">No bookings yet</p>
            <p className="text-neutral-500 text-sm mt-1">Start by browsing gear in your destination.</p>
            <a href="/browse" className="mt-4 inline-block text-sm font-medium text-primary-700 hover:underline">Browse gear →</a>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map(booking => {
              const cfg = STATUS_CONFIG[booking.status] ?? { label: booking.status, color: "bg-neutral-100 text-neutral-600" };
              return (
                <div key={booking.bookingId} className="bg-white rounded-2xl border border-neutral-200 p-5 flex items-center justify-between hover:border-primary-200 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1 flex-wrap">
                      <span className="font-mono text-sm font-medium text-neutral-700">{booking.bookingRef}</span>
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${cfg.color}`}>{cfg.label}</span>
                    </div>
                    <p className="text-sm text-neutral-700 font-medium truncate">{booking.itemName}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {booking.rentalStart} → {booking.rentalEnd}
                      {booking.itemCount > 1 && ` · ${booking.itemCount} items`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                    <p className="font-display font-bold text-neutral-900">${booking.totalAmount.toFixed(2)}</p>
                    {CANCELLABLE.has(booking.status) && (
                      <button
                        onClick={() => setCancelTarget(booking)}
                        className="p-1.5 text-neutral-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Cancel booking"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cancel confirmation modal */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6">
            <h2 className="text-lg font-display font-semibold text-neutral-900 mb-1">Cancel booking?</h2>
            <p className="text-sm text-neutral-500 mb-4">
              <span className="font-mono">{cancelTarget.bookingRef}</span> — {cancelTarget.itemName}
            </p>
            <div className="mb-5">
              <label className="text-xs font-medium text-neutral-500 uppercase tracking-wide block mb-1.5">
                Reason (optional)
              </label>
              <textarea
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                rows={2}
                placeholder="Let the supplier know why…"
                className="w-full px-3.5 py-2.5 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { setCancelTarget(null); setCancelReason(""); }}
                className="flex-1 py-2.5 border border-neutral-200 rounded-xl text-sm font-medium hover:bg-neutral-50 transition-colors"
              >
                Keep booking
              </button>
              <button
                onClick={() => cancel.mutate()}
                disabled={cancel.isPending}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {cancel.isPending ? "Cancelling…" : "Yes, cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
