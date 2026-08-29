"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, ShieldCheck, UserX, ChevronLeft, ChevronRight } from "lucide-react";
import { getAdminUsers, toggleUserActive } from "@/lib/api/admin";
import type { UserSession } from "@/types/auth";

export function AdminUsersClient({ user }: { user: UserSession }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState("");
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users", page, search, roleFilter],
    queryFn: () => getAdminUsers(user.accessToken, page, search || undefined, roleFilter || undefined),
  });

  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      toggleUserActive(user.accessToken, id, active),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const roleBadge = (role: string) => {
    const map: Record<string, string> = {
      admin: "bg-purple-100 text-purple-700",
      supplier: "bg-primary-100 text-primary-700",
      renter: "bg-blue-100 text-blue-700",
    };
    return map[role] ?? "bg-neutral-100 text-neutral-600";
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-neutral-900">Users</h1>
        <p className="mt-1 text-neutral-500">Manage accounts and access.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2.5 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
          />
        </div>
        <select
          value={roleFilter}
          onChange={e => { setRoleFilter(e.target.value); setPage(1); }}
          className="px-4 py-2.5 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 bg-white"
        >
          <option value="">All roles</option>
          <option value="renter">Renters</option>
          <option value="supplier">Suppliers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 border-b border-neutral-200">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">User</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Role</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Bookings</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Joined</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Status</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {isLoading && Array.from({ length: 8 }).map((_, i) => (
              <tr key={i}>
                {Array.from({ length: 6 }).map((_, j) => (
                  <td key={j} className="px-5 py-4">
                    <div className="h-4 bg-neutral-100 rounded animate-pulse" style={{ width: j === 0 ? "160px" : j === 5 ? "80px" : "60px" }} />
                  </td>
                ))}
              </tr>
            ))}
            {!isLoading && data?.items.map(u => (
              <tr key={u.id} className={`hover:bg-neutral-50 transition-colors ${!u.isActive ? "opacity-60" : ""}`}>
                <td className="px-5 py-4">
                  <p className="font-medium text-neutral-900">{u.fullName}</p>
                  <p className="text-xs text-neutral-500">{u.email}</p>
                </td>
                <td className="px-5 py-4">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${roleBadge(u.role)}`}>{u.role}</span>
                </td>
                <td className="px-5 py-4 text-neutral-600">{u.bookingCount}</td>
                <td className="px-5 py-4 text-neutral-500 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="px-5 py-4">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${u.isActive ? "bg-green-100 text-green-700" : "bg-neutral-100 text-neutral-500"}`}>
                    {u.isActive ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <button
                    onClick={() => toggle.mutate({ id: u.id, active: !u.isActive })}
                    disabled={toggle.isPending}
                    className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                      u.isActive
                        ? "border-red-200 text-red-600 hover:bg-red-50"
                        : "border-green-200 text-green-600 hover:bg-green-50"
                    }`}
                  >
                    {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                    {u.isActive ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}
            {!isLoading && data?.items.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-12 text-center text-neutral-400">No users found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm">
          <p className="text-neutral-500">{data.totalCount} users</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="p-2 rounded-lg border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-neutral-600">Page {page} of {data.totalPages}</span>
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
