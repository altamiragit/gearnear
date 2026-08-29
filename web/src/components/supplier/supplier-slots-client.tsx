"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Clock, Truck } from "lucide-react";
import { getDeliverySlots } from "@/lib/api/supplier";
import type { UserSession } from "@/types/auth";

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
function fmtDate(d: Date) { return d.toISOString().split("T")[0]; }
function fmtDisplay(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function SupplierSlotsClient({ user }: { user: UserSession }) {
  const today = new Date();
  const [weekStart, setWeekStart] = useState(today);
  const weekEnd = addDays(weekStart, 6);

  const { data: slots = [], isLoading } = useQuery({
    queryKey: ["supplier-slots", user.userId, fmtDate(weekStart)],
    queryFn: () => getDeliverySlots(user.accessToken, fmtDate(weekStart), fmtDate(weekEnd)),
  });

  const days = Array.from({ length: 7 }, (_, i) => fmtDate(addDays(weekStart, i)));

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">Delivery slots</h1>
        <p className="mt-1 text-neutral-500">Manage your available delivery windows for the week.</p>
      </div>

      {/* Week nav */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => setWeekStart(w => addDays(w, -7))}
          className="p-2 border border-neutral-200 rounded-xl hover:bg-neutral-50 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="font-medium text-neutral-700">
          {fmtDisplay(fmtDate(weekStart))} — {fmtDisplay(fmtDate(weekEnd))}
        </span>
        <button
          onClick={() => setWeekStart(w => addDays(w, 7))}
          className="p-2 border border-neutral-200 rounded-xl hover:bg-neutral-50 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          onClick={() => setWeekStart(today)}
          className="text-sm text-primary-700 hover:underline"
        >
          Today
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-7 gap-2">
          {days.map(d => (
            <div key={d} className="bg-white rounded-2xl border border-neutral-200 p-3 h-40 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          {days.map(date => {
            const daySlots = slots.filter(s => s.date === date);
            const isToday = date === fmtDate(today);
            return (
              <div key={date} className={`bg-white rounded-2xl border p-3 ${isToday ? "border-primary-300 ring-1 ring-primary-200" : "border-neutral-200"}`}>
                <p className={`text-xs font-medium mb-2 ${isToday ? "text-primary-700" : "text-neutral-500"}`}>
                  {fmtDisplay(date)}
                </p>
                {daySlots.length === 0 ? (
                  <p className="text-xs text-neutral-400 text-center py-3">No slots</p>
                ) : (
                  <div className="space-y-1.5">
                    {daySlots.map(slot => (
                      <div key={slot.id}
                        className={`rounded-lg p-2 text-xs ${slot.isAvailable ? "bg-green-50 border border-green-200" : "bg-neutral-50 border border-neutral-200"}`}
                      >
                        <div className="flex items-center gap-1 text-neutral-600">
                          <Clock className="w-2.5 h-2.5" />
                          {slot.startTime}–{slot.endTime}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5 text-neutral-500">
                          <Truck className="w-2.5 h-2.5" />
                          {slot.currentBookings}/{slot.maxDeliveries}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 bg-primary-50 border border-primary-200 rounded-2xl p-5">
        <p className="text-sm font-medium text-primary-800">Slot management coming soon</p>
        <p className="text-sm text-primary-700 mt-1">
          You&apos;ll be able to add, edit, and remove delivery windows directly from this calendar.
          For now, contact support to configure your delivery schedule.
        </p>
      </div>
    </div>
  );
}
