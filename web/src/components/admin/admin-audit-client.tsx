"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Activity } from "lucide-react";
import { getAuditLog } from "@/lib/api/admin";
import type { UserSession } from "@/types/auth";

const actionColor = (action: string) => {
  if (action.startsWith("create")) return "bg-green-100 text-green-700";
  if (action.startsWith("delete")) return "bg-red-100 text-red-700";
  if (action.startsWith("update") || action.startsWith("toggle")) return "bg-blue-100 text-blue-700";
  if (action.startsWith("resolve")) return "bg-purple-100 text-purple-700";
  return "bg-neutral-100 text-neutral-600";
};

export function AdminAuditClient({ user }: { user: UserSession }) {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-audit", page],
    queryFn: () => getAuditLog(user.accessToken, page),
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">Audit log</h1>
        <p className="mt-1 text-neutral-500">All admin actions, in order.</p>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 border-b border-neutral-200">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Actor</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Action</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Entity</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Key</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">When</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {isLoading && Array.from({ length: 15 }).map((_, i) => (
              <tr key={i}>
                {Array.from({ length: 5 }).map((_, j) => (
                  <td key={j} className="px-5 py-3.5">
                    <div className="h-4 bg-neutral-100 rounded animate-pulse" style={{ width: [120, 80, 60, 160, 80][j] + "px" }} />
                  </td>
                ))}
              </tr>
            ))}
            {!isLoading && data?.items.map(entry => (
              <tr key={entry.id} className="hover:bg-neutral-50 transition-colors">
                <td className="px-5 py-3.5 font-medium text-neutral-800">{entry.actorName}</td>
                <td className="px-5 py-3.5">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${actionColor(entry.action)}`}>
                    {entry.action.replace(/_/g, " ")}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-neutral-500">{entry.entityType}</td>
                <td className="px-5 py-3.5">
                  {/* Flags carry a key, disputes and users an id — show whichever exists,
                      shortening the id so the column stays readable. */}
                  <code className="text-xs text-neutral-500 font-mono" title={entry.entityKey ?? entry.entityId ?? ""}>
                    {entry.entityKey ?? (entry.entityId ? `${entry.entityId.slice(0, 8)}…` : "—")}
                  </code>
                </td>
                <td className="px-5 py-3.5 text-neutral-400 text-xs whitespace-nowrap">
                  {new Date(entry.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
            {!isLoading && data?.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-16 text-center">
                  <Activity className="w-8 h-8 text-neutral-200 mx-auto mb-2" />
                  <p className="text-neutral-400">No audit events yet.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm">
          <p className="text-neutral-500">{data.totalCount} events</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="p-2 rounded-lg border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-neutral-600">Page {page} of {data.totalPages}</span>
            <button onClick={() => setPage(p => Math.min(data.totalPages, p + 1))} disabled={page === data.totalPages}
              className="p-2 rounded-lg border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
