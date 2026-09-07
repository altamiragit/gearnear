"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Clock, Truck, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import {
  getSlotTemplates, createSlotTemplate, updateSlotTemplate, deleteSlotTemplate,
} from "@/lib/api/supplier";
import type { SlotTemplate, SaveSlotTemplateRequest, SlotOffsetReference } from "@/lib/api/supplier";
import type { UserSession } from "@/types/auth";

const OFFSET_LABELS: Record<SlotOffsetReference, string> = {
  booking_start: "rental start",
  booking_end:   "rental end",
  confirmation:  "confirmation",
};

const EMPTY_FORM: SaveSlotTemplateRequest = {
  label: "",
  slotStart: "09:00",
  slotEnd: "12:00",
  dayOffset: 0,
  offsetReference: "booking_start",
  maxBookings: 5,
  isActive: true,
};

// "on rental start" / "1 day before rental start" / "2 days after rental end"
function describeOffset(dayOffset: number, reference: SlotOffsetReference) {
  const anchor = OFFSET_LABELS[reference];
  if (dayOffset === 0) return `on ${anchor}`;
  const magnitude = Math.abs(dayOffset);
  const unit = magnitude === 1 ? "day" : "days";
  return `${magnitude} ${unit} ${dayOffset < 0 ? "before" : "after"} ${anchor}`;
}

// The API returns HH:mm:ss; <input type="time"> wants HH:mm.
const toTimeInput = (t: string) => t.slice(0, 5);

export function SupplierSlotsClient({ user }: { user: UserSession }) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SaveSlotTemplateRequest>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["slot-templates", user.userId],
    queryFn: () => getSlotTemplates(user.accessToken),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["slot-templates"] });

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
  }

  const saveMutation = useMutation({
    mutationFn: (data: SaveSlotTemplateRequest) =>
      editingId
        ? updateSlotTemplate(user.accessToken, editingId, data)
        : createSlotTemplate(user.accessToken, data),
    onSuccess: () => { invalidate(); closeForm(); },
    onError: (e: Error) => setError(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteSlotTemplate(user.accessToken, id),
    onSuccess: invalidate,
  });

  const toggleMutation = useMutation({
    mutationFn: (t: SlotTemplate) =>
      updateSlotTemplate(user.accessToken, t.id, {
        label: t.label,
        slotStart: t.slotStart,
        slotEnd: t.slotEnd,
        dayOffset: t.dayOffset,
        offsetReference: t.offsetReference,
        maxBookings: t.maxBookings,
        isActive: !t.isActive,
      }),
    onSuccess: invalidate,
  });

  function startEdit(t: SlotTemplate) {
    setEditingId(t.id);
    setForm({
      label: t.label,
      slotStart: toTimeInput(t.slotStart),
      slotEnd: toTimeInput(t.slotEnd),
      dayOffset: t.dayOffset,
      offsetReference: t.offsetReference,
      maxBookings: t.maxBookings,
      isActive: t.isActive,
    });
    setError(null);
    setShowForm(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.label.trim()) return setError("Give the window a name.");
    if (form.slotEnd <= form.slotStart) return setError("The end time must be after the start time.");
    if (form.maxBookings < 1) return setError("Max deliveries must be at least 1.");
    saveMutation.mutate(form);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-neutral-900">Delivery windows</h1>
          <p className="mt-1 text-neutral-500">
            Recurring windows applied to every booking &mdash; not a fixed calendar.
          </p>
        </div>
        <button
          onClick={() => (showForm ? closeForm() : setShowForm(true))}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-700 text-white rounded-xl text-sm font-medium hover:bg-primary-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add window
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-primary-200 p-6 mb-8 space-y-4">
          <h2 className="font-display font-semibold text-neutral-900">
            {editingId ? "Edit window" : "New window"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-neutral-500 mb-1">Name</label>
              <input
                value={form.label}
                onChange={e => setForm({ ...form, label: e.target.value })}
                placeholder="e.g. Morning delivery"
                className="w-full px-3 py-2 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-primary-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Starts</label>
              <input
                type="time" value={form.slotStart}
                onChange={e => setForm({ ...form, slotStart: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-primary-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Ends</label>
              <input
                type="time" value={form.slotEnd}
                onChange={e => setForm({ ...form, slotEnd: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-primary-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Days offset</label>
              <input
                type="number" value={form.dayOffset}
                onChange={e => setForm({ ...form, dayOffset: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-primary-400"
              />
              <p className="text-xs text-neutral-400 mt-1">Negative is before, positive is after.</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Relative to</label>
              <select
                value={form.offsetReference}
                onChange={e => setForm({ ...form, offsetReference: e.target.value as SlotOffsetReference })}
                className="w-full px-3 py-2 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-primary-400"
              >
                {(Object.keys(OFFSET_LABELS) as SlotOffsetReference[]).map(k => (
                  <option key={k} value={k}>{OFFSET_LABELS[k]}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Max deliveries</label>
              <input
                type="number" min={1} value={form.maxBookings}
                onChange={e => setForm({ ...form, maxBookings: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-primary-400"
              />
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-neutral-600">
              <input
                type="checkbox" checked={form.isActive}
                onChange={e => setForm({ ...form, isActive: e.target.checked })}
                className="rounded border-neutral-300"
              />
              Active
            </label>
          </div>

          <p className="text-sm text-neutral-500">
            Deliveries {describeOffset(form.dayOffset, form.offsetReference)}, {form.slotStart}&ndash;{form.slotEnd}.
          </p>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-3">
            <button
              type="submit" disabled={saveMutation.isPending}
              className="px-5 py-2.5 bg-primary-700 text-white rounded-xl text-sm font-medium hover:bg-primary-800 transition-colors disabled:opacity-60"
            >
              {saveMutation.isPending ? "Saving…" : editingId ? "Save changes" : "Add window"}
            </button>
            <button
              type="button" onClick={closeForm}
              className="px-5 py-2.5 border border-neutral-200 text-neutral-600 rounded-xl text-sm font-medium hover:bg-neutral-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-neutral-200 p-5 h-20 animate-pulse" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200 p-8 text-center">
          <p className="text-5xl mb-4">🚚</p>
          <p className="font-display font-semibold text-neutral-900 mb-2">No delivery windows yet</p>
          <p className="text-sm text-neutral-500">
            Add a window to tell renters when you can deliver. Each one applies to every booking.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map(t => (
            <div
              key={t.id}
              className={`bg-white rounded-2xl border p-5 flex items-center justify-between ${
                t.isActive ? "border-neutral-200" : "border-neutral-200 opacity-60"
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  t.isActive ? "bg-primary-50 text-primary-700" : "bg-neutral-100 text-neutral-400"
                }`}>
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <p className="font-medium text-neutral-900">{t.label}</p>
                    {!t.isActive && (
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-600">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {toTimeInput(t.slotStart)}&ndash;{toTimeInput(t.slotEnd)}, {describeOffset(t.dayOffset, t.offsetReference)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 text-xs text-neutral-500">
                  <Truck className="w-3.5 h-3.5" />
                  max {t.maxBookings}
                </span>
                <button
                  onClick={() => toggleMutation.mutate(t)}
                  title={t.isActive ? "Deactivate" : "Activate"}
                  className="p-2 text-neutral-400 hover:text-neutral-700 transition-colors"
                >
                  {t.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => startEdit(t)}
                  title="Edit"
                  className="p-2 text-neutral-400 hover:text-primary-700 transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteMutation.mutate(t.id)}
                  title="Delete"
                  className="p-2 text-neutral-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
