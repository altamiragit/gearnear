"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X, ToggleLeft, ToggleRight } from "lucide-react";
import { getFeatureFlags, toggleFeatureFlag, upsertFeatureFlag } from "@/lib/api/admin";
import type { UserSession } from "@/types/auth";

export function AdminFlagsClient({ user }: { user: UserSession }) {
  const [showAdd, setShowAdd] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin-flags"],
    queryFn: () => getFeatureFlags(user.accessToken),
  });

  const toggle = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) =>
      toggleFeatureFlag(user.accessToken, key, { isEnabled: enabled }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-flags"] }),
  });

  const upsert = useMutation({
    mutationFn: () => upsertFeatureFlag(user.accessToken, newKey, { isEnabled: false, description: newDesc }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-flags"] });
      setShowAdd(false);
      setNewKey("");
      setNewDesc("");
    },
  });

  return (
    <div>
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-neutral-900">Feature flags</h1>
          <p className="mt-1 text-neutral-500">Toggle platform features without a deploy.</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-neutral-900 text-white rounded-xl text-sm font-medium hover:bg-neutral-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add flag
        </button>
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="bg-white rounded-2xl border border-primary-200 p-5 mb-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-neutral-900">New feature flag</h3>
            <button onClick={() => setShowAdd(false)} className="p-1 hover:bg-neutral-100 rounded-lg transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Key</label>
              <input
                value={newKey}
                onChange={e => setNewKey(e.target.value.toLowerCase().replace(/\s+/g, "_"))}
                placeholder="e.g. enable_referrals"
                className="w-full px-3.5 py-2.5 border border-neutral-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Description</label>
              <input
                value={newDesc}
                onChange={e => setNewDesc(e.target.value)}
                placeholder="What does this flag control?"
                className="w-full px-3.5 py-2.5 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 border border-neutral-200 rounded-xl text-sm hover:bg-neutral-50 transition-colors">
              Cancel
            </button>
            <button
              onClick={() => upsert.mutate()}
              disabled={!newKey.trim() || upsert.isPending}
              className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-sm font-medium hover:bg-neutral-700 disabled:opacity-50 transition-colors"
            >
              {upsert.isPending ? "Creating…" : "Create flag"}
            </button>
          </div>
        </div>
      )}

      {/* Flags list */}
      <div className="space-y-3">
        {isLoading && Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-neutral-200 p-5 h-20 animate-pulse" />
        ))}

        {!isLoading && data?.map(flag => (
          <div key={flag.key} className={`bg-white rounded-2xl border p-5 flex items-center justify-between gap-4 transition-colors ${
            flag.isEnabled ? "border-green-200" : "border-neutral-200"
          }`}>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <code className="text-sm font-mono font-semibold text-neutral-800">{flag.key}</code>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  flag.isEnabled ? "bg-green-100 text-green-700" : "bg-neutral-100 text-neutral-500"
                }`}>
                  {flag.isEnabled ? "On" : "Off"}
                </span>
              </div>
              {flag.description && (
                <p className="text-sm text-neutral-500">{flag.description}</p>
              )}
              {flag.updatedAt && (
                <p className="text-xs text-neutral-400 mt-1">Last changed {new Date(flag.updatedAt).toLocaleDateString()}</p>
              )}
            </div>
            <button
              onClick={() => toggle.mutate({ key: flag.key, enabled: !flag.isEnabled })}
              disabled={toggle.isPending}
              className="flex-shrink-0 text-neutral-400 hover:text-neutral-700 disabled:opacity-50 transition-colors"
              title={flag.isEnabled ? "Disable" : "Enable"}
            >
              {flag.isEnabled
                ? <ToggleRight className="w-8 h-8 text-green-500" />
                : <ToggleLeft className="w-8 h-8 text-neutral-400" />
              }
            </button>
          </div>
        ))}

        {!isLoading && data?.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-neutral-200">
            <p className="text-4xl mb-3">🏳️</p>
            <p className="font-display font-semibold text-neutral-900">No feature flags</p>
            <p className="text-sm text-neutral-500 mt-1">Create one to control platform features dynamically.</p>
          </div>
        )}
      </div>
    </div>
  );
}
