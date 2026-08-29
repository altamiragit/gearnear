"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { getAdminDisputes, resolveDispute } from "@/lib/api/admin";
import type { AdminDispute } from "@/lib/api/admin";
import type { UserSession } from "@/types/auth";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "open", label: "Open" },
  { value: "under_review", label: "Under review" },
  { value: "resolved_renter", label: "Resolved (renter)" },
  { value: "resolved_supplier", label: "Resolved (supplier)" },
  { value: "resolved_split", label: "Resolved (split)" },
  { value: "escalated", label: "Escalated" },
];

const RESOLUTION_OPTIONS = [
  { value: "resolved_renter", label: "Resolve — renter wins" },
  { value: "resolved_supplier", label: "Resolve — supplier wins" },
  { value: "resolved_split", label: "Resolve — split" },
  { value: "escalated", label: "Escalate" },
  { value: "under_review", label: "Mark under review" },
];

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    open: "bg-red-100 text-red-700",
    under_review: "bg-amber-100 text-amber-700",
    resolved_renter: "bg-blue-100 text-blue-700",
    resolved_supplier: "bg-green-100 text-green-700",
    resolved_split: "bg-purple-100 text-purple-700",
    escalated: "bg-neutral-200 text-neutral-700",
  };
  return map[status] ?? "bg-neutral-100 text-neutral-600";
};

export function AdminDisputesClient({ user }: { user: UserSession }) {
  const [statusFilter, setStatusFilter] = useState("open");
  const [page, setPage] = useState(1);
  const [resolving, setResolving] = useState<AdminDispute | null>(null);
  const [resolutionStatus, setResolutionStatus] = useState("resolved_renter");
  const [resolutionNote, setResolutionNote] = useState("");
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin-disputes", page, statusFilter],
    queryFn: () => getAdminDisputes(user.accessToken, page, statusFilter || undefined),
  });

  const resolve = useMutation({
    mutationFn: () => resolveDispute(user.accessToken, resolving!.id, { status: resolutionStatus, resolutionNote }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-disputes"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
      setResolving(null);
      setResolutionNote("");
    },
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">Disputes</h1>
        <p className="mt-1 text-neutral-500">Review and resolve booking disputes.</p>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {STATUS_OPTIONS.map(opt => (
          <button
            key={opt.value}
            onClick={() => { setStatusFilter(opt.value); setPage(1); }}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
              statusFilter === opt.value
                ? "bg-neutral-900 text-white"
                : "bg-white border border-neutral-200 text-neutral-600 hover:border-neutral-300"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {isLoading && Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-neutral-200 p-5 h-24 animate-pulse" />
        ))}

        {!isLoading && data?.items.map(d => (
          <div key={d.id} className="bg-white rounded-2xl border border-neutral-200 p-5 flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="font-mono text-xs text-neutral-500">{d.bookingRef}</span>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${statusBadge(d.status)}`}>
                  {d.status.replace(/_/g, " ")}
                </span>
              </div>
              <p className="text-sm text-neutral-800 mb-1">{d.reason}</p>
              {d.resolutionNote && (
                <p className="text-xs text-neutral-500 italic">"{d.resolutionNote}"</p>
              )}
              <p className="text-xs text-neutral-400 mt-2">
                Opened by <span className="text-neutral-600">{d.openedByName}</span> · {new Date(d.createdAt).toLocaleDateString()}
              </p>
            </div>
            {["open", "under_review", "escalated"].includes(d.status) && (
              <button
                onClick={() => { setResolving(d); setResolutionStatus("resolved_renter"); setResolutionNote(""); }}
                className="flex-shrink-0 px-4 py-2 bg-neutral-900 text-white text-xs font-medium rounded-xl hover:bg-neutral-700 transition-colors"
              >
                Resolve
              </button>
            )}
          </div>
        ))}

        {!isLoading && data?.items.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-neutral-200">
            <p className="text-4xl mb-3">✅</p>
            <p className="font-display font-semibold text-neutral-900">No disputes</p>
            <p className="text-sm text-neutral-500 mt-1">Nothing to action in this category.</p>
          </div>
        )}
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm">
          <p className="text-neutral-500">{data.totalCount} disputes</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="p-2 rounded-lg border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-neutral-600">Page {page} of {data.totalPages}</span>
            <button onClick={() => setPage(p => Math.min(data.totalPages, p + 1))} disabled={page === data.totalPages}
              className="p-2 rounded-lg border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Resolve modal */}
      {resolving && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-neutral-100">
              <h2 className="text-lg font-display font-semibold text-neutral-900">Resolve dispute</h2>
              <button onClick={() => setResolving(null)} className="p-1.5 hover:bg-neutral-100 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-neutral-600 mb-1"><span className="font-medium">Booking:</span> {resolving.bookingRef}</p>
              <p className="text-sm text-neutral-600 mb-4"><span className="font-medium">Reason:</span> {resolving.reason}</p>

              <div className="mb-4">
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">Resolution</label>
                <select
                  value={resolutionStatus}
                  onChange={e => setResolutionStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 bg-white"
                >
                  {RESOLUTION_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">Note (optional)</label>
                <textarea
                  value={resolutionNote}
                  onChange={e => setResolutionNote(e.target.value)}
                  rows={3}
                  placeholder="Explain the decision…"
                  className="w-full px-3.5 py-2.5 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 resize-none"
                />
              </div>

              <div className="flex gap-3">
                <button onClick={() => setResolving(null)} className="flex-1 py-2.5 border border-neutral-200 rounded-xl text-sm font-medium hover:bg-neutral-50 transition-colors">
                  Cancel
                </button>
                <button
                  onClick={() => resolve.mutate()}
                  disabled={resolve.isPending}
                  className="flex-1 py-2.5 bg-neutral-900 text-white rounded-xl text-sm font-medium hover:bg-neutral-700 disabled:opacity-50 transition-colors"
                >
                  {resolve.isPending ? "Saving…" : "Confirm"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
