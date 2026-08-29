"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { parseISO, format } from "date-fns";
import {
  PackageCheck, Truck, MapPin, Clock, CheckCircle2, AlertTriangle,
  PlayCircle, Hand, User, X, Loader2,
} from "lucide-react";
import {
  getDriverStats, getDriverDeliveries, advanceDelivery,
  type DriverDelivery, type DriverAction,
} from "@/lib/api/driver";
import { ApiError } from "@/lib/api/client";
import type { UserSession } from "@/types/auth";
import { toast } from "sonner";

const TABS: { value: string | undefined; label: string }[] = [
  { value: "available",  label: "Available" },
  { value: "assigned",   label: "Assigned" },
  { value: "in_transit", label: "In transit" },
  { value: "completed",  label: "Completed" },
  { value: undefined,    label: "All mine" },
];

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  unassigned: { label: "Available",   color: "bg-neutral-100 text-neutral-600" },
  assigned:   { label: "Assigned",    color: "bg-blue-100 text-blue-700" },
  in_transit: { label: "In transit",  color: "bg-amber-100 text-amber-700" },
  completed:  { label: "Completed",   color: "bg-green-100 text-green-700" },
  failed:     { label: "Failed",      color: "bg-red-100 text-red-600" },
};

function fmtDate(d: string | null): string {
  if (!d) return "Unscheduled";
  try { return format(parseISO(d), "EEE, MMM d"); } catch { return d; }
}
function fmtWindow(s: string | null, e: string | null): string | null {
  if (!s || !e) return null;
  return `${s.slice(0, 5)}–${e.slice(0, 5)}`;
}
function fullAddress(d: DriverDelivery): string {
  return [d.addressLine1, d.addressLine2, d.city, d.postcode].filter(Boolean).join(", ");
}

export function DriverDeliveriesClient({ user }: { user: UserSession }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<string | undefined>("assigned");
  const [modal, setModal] = useState<{ delivery: DriverDelivery; mode: "complete" | "fail" } | null>(null);

  const { data: stats } = useQuery({
    queryKey: ["driver-stats", user.userId],
    queryFn: () => getDriverStats(user.accessToken),
  });

  const { data: deliveries = [], isLoading } = useQuery({
    queryKey: ["driver-deliveries", user.userId, tab],
    queryFn: () => getDriverDeliveries(user.accessToken, tab),
  });

  const advance = useMutation({
    mutationFn: ({ id, action, body }: {
      id: string; action: DriverAction; body?: { notes?: string; proofPhotoUrl?: string; failureReason?: string };
    }) => advanceDelivery(user.accessToken, id, action, body),
    onSuccess: (_data, vars) => {
      const msg: Record<DriverAction, string> = {
        claim: "Delivery claimed", start: "Delivery started",
        complete: "Marked as delivered", fail: "Issue reported",
      };
      toast.success(msg[vars.action]);
      setModal(null);
      qc.invalidateQueries({ queryKey: ["driver-deliveries"] });
      qc.invalidateQueries({ queryKey: ["driver-stats"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Something went wrong"),
  });

  const statCards = [
    { icon: PackageCheck, label: "Assigned today", value: stats?.assignedToday ?? "—", color: "bg-blue-50 text-blue-700" },
    { icon: Truck,        label: "In transit",     value: stats?.inTransit ?? "—",     color: "bg-amber-50 text-amber-700" },
    { icon: CheckCircle2, label: "Completed today",value: stats?.completedToday ?? "—",color: "bg-green-50 text-green-700" },
    { icon: Clock,        label: "Upcoming",       value: stats?.upcomingTotal ?? "—", color: "bg-primary-50 text-primary-700" },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">
          Your runs, {user.fullName.split(" ")[0]}
        </h1>
        <p className="mt-1 text-neutral-500">Deliveries and pickups assigned to you.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-white rounded-2xl p-5 border border-neutral-200">
            <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center mb-3`}>
              <Icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-display font-bold text-neutral-900">{value}</p>
            <p className="text-xs text-neutral-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {TABS.map(t => (
          <button
            key={t.label}
            onClick={() => setTab(t.value)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              tab === t.value
                ? "bg-primary-700 text-white"
                : "border border-neutral-200 text-neutral-600 hover:border-primary-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-neutral-200 p-5 h-40 animate-pulse" />
          ))}
        </div>
      ) : deliveries.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-neutral-200">
          <p className="text-4xl mb-3">🚚</p>
          <p className="font-display font-semibold text-neutral-900">Nothing here right now</p>
          <p className="text-sm text-neutral-500 mt-1">
            {tab === "available" ? "No unclaimed jobs in your area." : "Check the Available tab for jobs to claim."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {deliveries.map(d => (
            <DeliveryCard
              key={d.id}
              d={d}
              busy={advance.isPending}
              onClaim={() => advance.mutate({ id: d.id, action: "claim" })}
              onStart={() => advance.mutate({ id: d.id, action: "start" })}
              onComplete={() => setModal({ delivery: d, mode: "complete" })}
              onFail={() => setModal({ delivery: d, mode: "fail" })}
            />
          ))}
        </div>
      )}

      {modal && (
        <ActionModal
          delivery={modal.delivery}
          mode={modal.mode}
          busy={advance.isPending}
          onClose={() => setModal(null)}
          onConfirm={(body) =>
            advance.mutate({ id: modal.delivery.id, action: modal.mode === "complete" ? "complete" : "fail", body })
          }
        />
      )}
    </div>
  );
}

function DeliveryCard({
  d, busy, onClaim, onStart, onComplete, onFail,
}: {
  d: DriverDelivery; busy: boolean;
  onClaim: () => void; onStart: () => void; onComplete: () => void; onFail: () => void;
}) {
  const cfg = STATUS_CONFIG[d.status] ?? { label: d.status, color: "bg-neutral-100 text-neutral-600" };
  const window = fmtWindow(d.scheduledWindowStart, d.scheduledWindowEnd);
  const isPickup = d.type === "pickup";
  const mapHref = d.lat != null && d.lng != null
    ? `https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress(d))}`;

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-5">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
            isPickup ? "bg-purple-100 text-purple-700" : "bg-primary-100 text-primary-700"
          }`}>
            {isPickup ? <PackageCheck className="w-3.5 h-3.5" /> : <Truck className="w-3.5 h-3.5" />}
            {isPickup ? "Pickup" : "Delivery"}
          </span>
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${cfg.color}`}>{cfg.label}</span>
          <span className="font-mono text-xs text-neutral-500">{d.bookingRef}</span>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-sm font-semibold text-neutral-900">{fmtDate(d.scheduledDate)}</p>
          {window && <p className="text-xs text-neutral-500">{window}</p>}
        </div>
      </div>

      <p className="font-medium text-neutral-900">{d.itemTitle}</p>

      <div className="mt-2 space-y-1 text-sm text-neutral-600">
        <p className="flex items-center gap-2"><User className="w-4 h-4 text-neutral-400" /> {d.recipientName}</p>
        <a href={mapHref} target="_blank" rel="noopener noreferrer"
           className="flex items-start gap-2 hover:text-primary-700 transition-colors group">
          <MapPin className="w-4 h-4 text-neutral-400 mt-0.5 group-hover:text-primary-600" />
          <span>
            {d.addressName && <span className="font-medium text-neutral-800">{d.addressName}. </span>}
            {fullAddress(d) || "Address on file"}
          </span>
        </a>
      </div>

      {d.specialInstructions && (
        <p className="mt-3 text-sm bg-amber-50 text-amber-800 rounded-lg px-3 py-2">
          <span className="font-medium">Note:</span> {d.specialInstructions}
        </p>
      )}
      {d.status === "failed" && d.failureReason && (
        <p className="mt-3 text-sm bg-red-50 text-red-700 rounded-lg px-3 py-2">
          <span className="font-medium">Reported issue:</span> {d.failureReason}
        </p>
      )}
      {d.status === "completed" && d.driverNotes && (
        <p className="mt-3 text-sm bg-green-50 text-green-800 rounded-lg px-3 py-2">
          <span className="font-medium">Delivered:</span> {d.driverNotes}
        </p>
      )}

      {/* Actions */}
      {(d.status === "unassigned" || d.status === "assigned" || d.status === "in_transit") && (
        <div className="mt-4 flex gap-2">
          {d.status === "unassigned" && (
            <button onClick={onClaim} disabled={busy}
              className="flex items-center gap-1.5 px-4 py-2 bg-primary-700 text-white rounded-lg text-sm font-medium hover:bg-primary-800 disabled:opacity-50 transition-colors">
              <Hand className="w-4 h-4" /> Claim job
            </button>
          )}
          {d.status === "assigned" && (
            <button onClick={onStart} disabled={busy}
              className="flex items-center gap-1.5 px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700 disabled:opacity-50 transition-colors">
              <PlayCircle className="w-4 h-4" /> Start run
            </button>
          )}
          {d.status === "in_transit" && (
            <>
              <button onClick={onComplete} disabled={busy}
                className="flex items-center gap-1.5 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors">
                <CheckCircle2 className="w-4 h-4" /> Mark delivered
              </button>
              <button onClick={onFail} disabled={busy}
                className="flex items-center gap-1.5 px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 disabled:opacity-50 transition-colors">
                <AlertTriangle className="w-4 h-4" /> Report issue
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ActionModal({
  delivery, mode, busy, onClose, onConfirm,
}: {
  delivery: DriverDelivery;
  mode: "complete" | "fail";
  busy: boolean;
  onClose: () => void;
  onConfirm: (body: { notes?: string; proofPhotoUrl?: string; failureReason?: string }) => void;
}) {
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState("");
  const [reason, setReason] = useState("");
  const isComplete = mode === "complete";

  function submit() {
    if (isComplete) {
      onConfirm({ notes: notes.trim() || undefined, proofPhotoUrl: proof.trim() || undefined });
    } else {
      if (!reason.trim()) return;
      onConfirm({ failureReason: reason.trim(), notes: notes.trim() || undefined });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4"
         onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-display font-bold text-neutral-900">
            {isComplete ? "Confirm delivery" : "Report an issue"}
          </h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-700">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-neutral-500 mb-4">
          {delivery.itemTitle} · <span className="font-mono">{delivery.bookingRef}</span>
        </p>

        {isComplete ? (
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-neutral-700">Proof photo URL <span className="text-neutral-400">(optional)</span></label>
              <input value={proof} onChange={e => setProof(e.target.value)} placeholder="https://…"
                className="mt-1 w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:border-primary-600 focus:ring-primary-600/20 outline-none" />
            </div>
            <div>
              <label className="text-sm font-medium text-neutral-700">Notes <span className="text-neutral-400">(optional)</span></label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
                placeholder="Left with concierge, room 412…"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm focus:border-primary-600 focus:ring-primary-600/20 outline-none" />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-neutral-700">What went wrong? <span className="text-red-500">*</span></label>
              <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} autoFocus
                placeholder="Recipient not available, address inaccessible…"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm focus:border-primary-600 focus:ring-primary-600/20 outline-none" />
            </div>
          </div>
        )}

        <div className="mt-5 flex gap-2 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-neutral-600 hover:text-neutral-900">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || (!isComplete && !reason.trim())}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50 transition-colors ${
              isComplete ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {isComplete ? "Confirm delivered" : "Submit report"}
          </button>
        </div>
      </div>
    </div>
  );
}
