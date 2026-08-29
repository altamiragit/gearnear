"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { getSupplierBookings, updateBookingStatus } from "@/lib/api/supplier";
import type { UserSession } from "@/types/auth";

const STATUS_TABS = [
  { value: undefined, label: "All" },
  { value: "pending_confirmation", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending_confirmation: { label: "Pending",   color: "bg-yellow-100 text-yellow-700" },
  confirmed:            { label: "Confirmed", color: "bg-blue-100 text-blue-700" },
  active:               { label: "Active",    color: "bg-green-100 text-green-700" },
  completed:            { label: "Completed", color: "bg-primary-100 text-primary-700" },
  cancelled:            { label: "Cancelled", color: "bg-red-100 text-red-600" },
};

export function SupplierBookingsClient({ user }: { user: UserSession }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["supplier-bookings", user.userId, status, page],
    queryFn: () => getSupplierBookings(user.accessToken, page, status),
  });

  const actionMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "confirm" | "decline" }) =>
      updateBookingStatus(user.accessToken, id, action),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["supplier-bookings"] }),
  });

  const bookings = data?.items ?? [];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">Bookings</h1>
        <p className="mt-1 text-neutral-500">{data?.totalCount ?? 0} total bookings</p>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {STATUS_TABS.map(tab => (
          <button
            key={tab.label}
            onClick={() => { setStatus(tab.value); setPage(1); }}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              status === tab.value
                ? "bg-primary-700 text-white"
                : "border border-neutral-200 text-neutral-600 hover:border-primary-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-neutral-200 p-5 h-24 animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-neutral-200">
          <p className="text-4xl mb-3">📭</p>
          <p className="font-display font-semibold text-neutral-900">No bookings found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map(b => {
            const cfg = STATUS_CONFIG[b.status] ?? { label: b.status, color: "bg-neutral-100 text-neutral-600" };
            const isPending = b.status === "pending_confirmation";
            return (
              <div key={b.bookingId} className="bg-white rounded-2xl border border-neutral-200 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-mono text-sm font-medium text-neutral-700">{b.bookingRef}</span>
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${cfg.color}`}>{cfg.label}</span>
                    </div>
                    <p className="font-medium text-neutral-900 truncate">{b.itemTitle}</p>
                    <p className="text-sm text-neutral-500 mt-0.5">
                      {b.renterName} · {b.rentalStart} → {b.rentalEnd}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <p className="font-display font-bold text-neutral-900">${b.totalAmount.toFixed(2)}</p>
                    {isPending && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => actionMutation.mutate({ id: b.bookingId, action: "confirm" })}
                          disabled={actionMutation.isPending}
                          className="flex items-center gap-1.5 px-3 py-2 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          onClick={() => actionMutation.mutate({ id: b.bookingId, action: "decline" })}
                          disabled={actionMutation.isPending}
                          className="flex items-center gap-1.5 px-3 py-2 bg-red-600 text-white rounded-lg text-xs font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" /> Decline
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: data.totalPages }, (_, i) => i + 1).map(p => (
            <button key={p} onClick={() => setPage(p)}
              className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                p === page ? "bg-primary-700 text-white" : "border border-neutral-200 text-neutral-600 hover:border-primary-300"
              }`}
            >{p}</button>
          ))}
        </div>
      )}
    </div>
  );
}
