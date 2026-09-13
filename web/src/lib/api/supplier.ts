import { createApiClient } from "./client";
import type { ApiResponse, PagedResult } from "@/types/api";

export interface SupplierStats {
  totalListings: number;
  activeListings: number;
  pendingBookings: number;
  activeBookings: number;
  totalRevenue: number;
  monthRevenue: number;
  avgRating: number | null;
  totalReviews: number;
}

export interface SupplierBooking {
  bookingId: string;
  bookingRef: string;
  status: string;
  renterName: string;
  itemTitle: string;
  rentalStart: string;
  rentalEnd: string;
  totalAmount: number;
  createdAt: string;
}

export interface SupplierItem {
  id: string;
  title: string;
  dailyRate: number;
  depositAmount: number;
  bookingType: string;
  isActive: boolean;
  avgRating: number | null;
  reviewCount: number;
  primaryPhotoUrl: string | null;
  cityId: string;
  categoryId: string;
}

export interface CreateItemRequest {
  title: string;
  description: string;
  specs?: string;
  dailyRate: number;
  depositAmount: number;
  bufferDays: number;
  bookingType: "instant" | "request";
  cityId: string;
  categoryId: string;
}

// A recurring delivery window, not a dated slot. dayOffset counts from
// offsetReference, so "-1 / booking_start" means the day before a rental begins.
export type SlotOffsetReference = "booking_start" | "booking_end" | "confirmation";

export interface SlotTemplate {
  id: string;
  supplierId: string;
  label: string;
  dayOffset: number;
  offsetReference: SlotOffsetReference;
  slotStart: string;
  slotEnd: string;
  maxBookings: number;
  isActive: boolean;
}

export interface SaveSlotTemplateRequest {
  label: string;
  slotStart: string;
  slotEnd: string;
  dayOffset: number;
  offsetReference: SlotOffsetReference;
  maxBookings: number;
  isActive: boolean;
}

// One payout per booking. Status is pending | processing | paid | failed | on_hold
// (chk_payouts_status). netAmount always equals grossAmount - platformFee.
export interface Payout {
  id: string;
  bookingId: string;
  grossAmount: number;
  platformFee: number;
  netAmount: number;
  status: string;
  paidAt: string | null;
  scheduledFor: string | null;
}

// Totals across every payout, not just the page being viewed.
export interface SupplierEarnings {
  paidTotal: number;
  pendingTotal: number;
  platformFeeTotal: number;
  payoutCount: number;
}

export async function getSupplierStats(token: string): Promise<SupplierStats> {
  const client = createApiClient(token);
  const res = await client.get("supplier/stats").json<ApiResponse<SupplierStats>>();
  return res.data!;
}

export async function getSupplierBookings(token: string, page = 1, status?: string): Promise<PagedResult<SupplierBooking>> {
  const client = createApiClient(token);
  const qs = new URLSearchParams({ page: String(page), pageSize: "20" });
  if (status) qs.set("status", status);
  const res = await client.get(`supplier/bookings?${qs}`).json<ApiResponse<PagedResult<SupplierBooking>>>();
  return res.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0, hasNextPage: false };
}

export async function getSupplierListings(token: string, page = 1): Promise<PagedResult<SupplierItem>> {
  const client = createApiClient(token);
  const res = await client.get(`supplier/listings?page=${page}&pageSize=20`).json<ApiResponse<PagedResult<SupplierItem>>>();
  return res.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0, hasNextPage: false };
}

export async function createListing(token: string, data: CreateItemRequest): Promise<{ id: string }> {
  const client = createApiClient(token);
  try {
    const res = await client.post("supplier/listings", { json: data }).json<ApiResponse<{ id: string }>>();
    if (!res.data) throw new Error(res.error ?? "Could not create the listing.");
    return res.data;
  } catch (e) {
    throw await apiError(e, "Could not create the listing.");
  }
}

export async function toggleListingActive(token: string, itemId: string, isActive: boolean): Promise<void> {
  const client = createApiClient(token);
  await client.patch(`supplier/listings/${itemId}/active`, { json: { isActive } });
}

export async function updateBookingStatus(token: string, bookingId: string, action: "confirm" | "decline"): Promise<void> {
  const client = createApiClient(token);
  await client.post(`supplier/bookings/${bookingId}/${action}`);
}

// ky throws on non-2xx before the body is read, so the ApiResponse.error the API
// sends is otherwise lost behind a generic "Request failed".
async function apiError(e: unknown, fallback: string): Promise<Error> {
  const res = (e as { response?: Response }).response;
  if (res) {
    try {
      const body = await res.json() as ApiResponse<unknown>;
      if (body?.error) return new Error(body.error);
    } catch { /* body was not an ApiResponse */ }
  }
  return new Error(fallback);
}

// <input type="time"> yields "HH:mm", but TimeOnly only parses "HH:mm:ss".
const toApiTime = (t: string) => (t.length === 5 ? `${t}:00` : t);

const toApiPayload = (data: SaveSlotTemplateRequest): SaveSlotTemplateRequest => ({
  ...data,
  slotStart: toApiTime(data.slotStart),
  slotEnd: toApiTime(data.slotEnd),
});

export async function getSlotTemplates(token: string, activeOnly = false): Promise<SlotTemplate[]> {
  const client = createApiClient(token);
  const res = await client.get(`supplier/slots?activeOnly=${activeOnly}`).json<ApiResponse<SlotTemplate[]>>();
  return res.data ?? [];
}

export async function createSlotTemplate(token: string, data: SaveSlotTemplateRequest): Promise<SlotTemplate> {
  const client = createApiClient(token);
  try {
    const res = await client.post("supplier/slots", { json: toApiPayload(data) }).json<ApiResponse<SlotTemplate>>();
    if (!res.data) throw new Error(res.error ?? "Could not create the delivery window.");
    return res.data;
  } catch (e) {
    throw await apiError(e, "Could not create the delivery window.");
  }
}

export async function updateSlotTemplate(token: string, id: string, data: SaveSlotTemplateRequest): Promise<SlotTemplate> {
  const client = createApiClient(token);
  try {
    const res = await client.put(`supplier/slots/${id}`, { json: toApiPayload(data) }).json<ApiResponse<SlotTemplate>>();
    if (!res.data) throw new Error(res.error ?? "Could not update the delivery window.");
    return res.data;
  } catch (e) {
    throw await apiError(e, "Could not update the delivery window.");
  }
}

export async function deleteSlotTemplate(token: string, id: string): Promise<void> {
  const client = createApiClient(token);
  await client.delete(`supplier/slots/${id}`);
}

export async function getPayouts(token: string, page = 1): Promise<PagedResult<Payout>> {
  const client = createApiClient(token);
  const res = await client.get(`supplier/payouts?page=${page}&pageSize=20`).json<ApiResponse<PagedResult<Payout>>>();
  return res.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0, hasNextPage: false };
}

export async function getSupplierEarnings(token: string): Promise<SupplierEarnings> {
  const client = createApiClient(token);
  const res = await client.get("supplier/earnings").json<ApiResponse<SupplierEarnings>>();
  return res.data ?? { paidTotal: 0, pendingTotal: 0, platformFeeTotal: 0, payoutCount: 0 };
}

// ── Photo upload ────────────────────────────────────────────────────────────

export interface ItemPhoto {
  photoId: string;
  itemId: string;
  url: string;
  displayOrder: number;
  isPrimary: boolean;
  createdAt: string;
}

export async function getListingPhotos(token: string, itemId: string): Promise<ItemPhoto[]> {
  const res = await createApiClient(token)
    .get(`supplier/listings/${itemId}/photos`)
    .json<ApiResponse<ItemPhoto[]>>();
  return res.data ?? [];
}

export async function uploadListingPhoto(token: string, itemId: string, file: File): Promise<ItemPhoto> {
  const form = new FormData();
  form.append("file", file);
  const res = await createApiClient(token)
    .post(`supplier/listings/${itemId}/photos`, { body: form })
    .json<ApiResponse<ItemPhoto>>();
  if (!res.success || !res.data) throw new Error(res.error ?? "Upload failed");
  return res.data;
}

export async function deleteListingPhoto(token: string, itemId: string, photoId: string): Promise<void> {
  await createApiClient(token).delete(`supplier/listings/${itemId}/photos/${photoId}`);
}

