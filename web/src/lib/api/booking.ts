import { createApiClient } from "./client";
import type { ApiResponse, PagedResult } from "@/types/api";

export interface CreateBookingRequest {
  renterId: string;
  supplierId: string;
  cityId: string;
  rentalStart: string; // YYYY-MM-DD
  rentalEnd: string;
  items: { itemId: string; quantity: number }[];
  deliveryHotelName: string;
  deliveryAddress: string;
}

export interface BookingItemDetail {
  itemId: string;
  itemTitle: string;
  dailyRate: number;
  deposit: number;
  quantity: number;
  lineTotal: number;
}

export interface BookingDraft {
  bookingId: string;
  bookingRef: string;
  status: string;
  rentalStart: string;
  rentalEnd: string;
  subtotal: number;
  depositTotal: number;
  platformFee: number;
  totalAmount: number;
  holdExpiresAt: string;
  items: BookingItemDetail[];
}

export interface BookingDetail {
  bookingId: string;
  bookingRef: string;
  renterId: string;
  status: string;
  rentalStart: string;
  rentalEnd: string;
  totalAmount: number;
  createdAt: string;
}

export interface BookingSummary {
  bookingId: string;
  bookingRef: string;
  itemName: string;
  itemCount: number;
  rentalStart: string;
  rentalEnd: string;
  totalAmount: number;
  status: string;
  createdAt: string;
}

export interface PaymentIntentResult {
  paymentId: string;
  clientSecret: string;
  stripePaymentIntentId: string;
  amount: number;
  currency: string;
}

export async function createBookingDraft(request: CreateBookingRequest, accessToken: string): Promise<BookingDraft> {
  const res = await createApiClient(accessToken)
    .post("bookings", { json: request })
    .json<ApiResponse<BookingDraft>>();
  if (!res.success || !res.data) throw new Error(res.error ?? "Failed to create booking");
  return res.data;
}

export async function confirmBooking(bookingId: string, accessToken: string): Promise<BookingDetail> {
  const res = await createApiClient(accessToken)
    .post(`bookings/${bookingId}/confirm`)
    .json<ApiResponse<BookingDetail>>();
  if (!res.success || !res.data) throw new Error(res.error ?? "Failed to confirm booking");
  return res.data;
}

export async function cancelBooking(bookingId: string, reason: string, accessToken: string): Promise<void> {
  const res = await createApiClient(accessToken)
    .post(`bookings/${bookingId}/cancel`, { json: { reason } })
    .json<ApiResponse<boolean>>();
  if (!res.success) throw new Error(res.error ?? "Failed to cancel booking");
}

export async function getBooking(bookingId: string, accessToken: string): Promise<BookingDetail | null> {
  const res = await createApiClient(accessToken)
    .get(`bookings/${bookingId}`)
    .json<ApiResponse<BookingDetail>>();
  return res.data ?? null;
}

export async function getRenterBookings(
  userId: string,
  accessToken: string,
  page = 1,
  pageSize = 20,
): Promise<PagedResult<BookingSummary>> {
  const res = await createApiClient(accessToken)
    .get(`bookings/renter/${userId}?page=${page}&pageSize=${pageSize}`)
    .json<ApiResponse<PagedResult<BookingSummary>>>();
  return res.data ?? { items: [], totalCount: 0, page: 1, pageSize, totalPages: 0, hasNextPage: false };
}

export async function createPaymentIntent(bookingId: string, accessToken: string): Promise<PaymentIntentResult> {
  const res = await createApiClient(accessToken)
    .post("payments/intent", { json: { bookingId } })
    .json<ApiResponse<PaymentIntentResult>>();
  if (!res.success || !res.data) throw new Error(res.error ?? "Failed to create payment intent");
  return res.data;
}
