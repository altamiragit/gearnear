import { createApiClient } from "./client";
import type { ApiResponse } from "@/types/api";

export type DeliveryStatus =
  | "unassigned" | "assigned" | "in_transit" | "completed" | "failed";

export type DriverAction = "claim" | "start" | "complete" | "fail";

export interface DriverDelivery {
  id: string;
  bookingId: string;
  bookingRef: string;
  type: "delivery" | "pickup";
  status: DeliveryStatus;
  scheduledDate: string | null;        // yyyy-MM-dd
  scheduledWindowStart: string | null; // HH:mm:ss
  scheduledWindowEnd: string | null;   // HH:mm:ss
  itemTitle: string;
  recipientName: string;
  addressName: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postcode: string | null;
  lat: number | null;
  lng: number | null;
  specialInstructions: string | null;
  driverNotes: string | null;
  proofPhotoUrl: string | null;
  failureReason: string | null;
  completedAt: string | null;
}

export interface DriverStats {
  assignedToday: number;
  inTransit: number;
  completedToday: number;
  upcomingTotal: number;
}

export interface AdvanceBody {
  notes?: string;
  proofPhotoUrl?: string;
  failureReason?: string;
}

export async function getDriverStats(token: string): Promise<DriverStats> {
  const client = createApiClient(token);
  const res = await client.get("driver/stats").json<ApiResponse<DriverStats>>();
  return res.data ?? { assignedToday: 0, inTransit: 0, completedToday: 0, upcomingTotal: 0 };
}

export async function getDriverDeliveries(token: string, status?: string): Promise<DriverDelivery[]> {
  const client = createApiClient(token);
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  const res = await client.get(`driver/deliveries${qs}`).json<ApiResponse<DriverDelivery[]>>();
  return res.data ?? [];
}

export async function advanceDelivery(
  token: string, deliveryId: string, action: DriverAction, body?: AdvanceBody
): Promise<void> {
  const client = createApiClient(token);
  await client.post(`driver/deliveries/${deliveryId}/${action}`, { json: body ?? {} });
}

export async function recordDriverLocation(
  token: string, lat: number, lng: number
): Promise<void> {
  const client = createApiClient(token);
  await client.post("driver/location", { json: { lat, lng } });
}
