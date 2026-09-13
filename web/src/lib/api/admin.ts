import { createApiClient } from "./client";
import type { ApiResponse, PagedResult } from "@/types/api";

export interface PlatformStats {
  totalUsers: number;
  totalSuppliers: number;
  totalItems: number;
  activeBookings: number;
  openDisputes: number;
  totalRevenue: number;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  bookingCount: number;
}

export interface AdminDispute {
  id: string;
  bookingId: string;
  bookingRef: string;
  openedByName: string;
  reason: string;
  status: string;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FeatureFlag {
  key: string;
  isEnabled: boolean;
  description: string | null;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string | null;
  action: string;
  entityType: string;
  // Flags are identified by key, disputes and users by id. Exactly one is set.
  entityKey: string | null;
  entityId: string | null;
  createdAt: string;
}

export async function getAdminStats(token: string): Promise<PlatformStats> {
  const res = await createApiClient(token).get("admin/stats").json<ApiResponse<PlatformStats>>();
  return res.data!;
}

export async function getAdminUsers(token: string, page = 1, search?: string, role?: string): Promise<PagedResult<AdminUser>> {
  const qs = new URLSearchParams({ page: String(page), pageSize: "20" });
  if (search) qs.set("search", search);
  if (role) qs.set("role", role);
  const res = await createApiClient(token).get(`admin/users?${qs}`).json<ApiResponse<PagedResult<AdminUser>>>();
  return res.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0, hasNextPage: false };
}

export async function toggleUserActive(token: string, userId: string, isActive: boolean): Promise<void> {
  await createApiClient(token).patch(`admin/users/${userId}/active`, { json: { isActive } });
}

export async function getAdminDisputes(token: string, page = 1, status?: string): Promise<PagedResult<AdminDispute>> {
  const qs = new URLSearchParams({ page: String(page), pageSize: "20" });
  if (status) qs.set("status", status);
  const res = await createApiClient(token).get(`admin/disputes?${qs}`).json<ApiResponse<PagedResult<AdminDispute>>>();
  return res.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0, hasNextPage: false };
}

export async function resolveDispute(token: string, disputeId: string, body: { status: string; resolutionNote: string }): Promise<void> {
  await createApiClient(token).post(`admin/disputes/${disputeId}/resolve`, { json: body });
}

export async function getFeatureFlags(token: string): Promise<FeatureFlag[]> {
  const res = await createApiClient(token).get("admin/flags").json<ApiResponse<FeatureFlag[]>>();
  return res.data ?? [];
}

export async function toggleFeatureFlag(token: string, key: string, body: { isEnabled: boolean }): Promise<void> {
  await createApiClient(token).patch(`admin/flags/${key}/toggle`, { json: body });
}

export async function upsertFeatureFlag(token: string, key: string, body: { isEnabled: boolean; description?: string }): Promise<void> {
  await createApiClient(token).put(`admin/flags/${key}`, { json: body });
}

export async function getAuditLog(token: string, page = 1): Promise<PagedResult<AuditLogEntry>> {
  const res = await createApiClient(token).get(`admin/audit?page=${page}&pageSize=50`).json<ApiResponse<PagedResult<AuditLogEntry>>>();
  return res.data ?? { items: [], totalCount: 0, page: 1, pageSize: 50, totalPages: 0, hasNextPage: false };
}
