import { createApiClient } from "./client";
import type { ApiResponse, PagedResult } from "@/types/api";

export interface CityDto {
  id: string;
  name: string;
  countryCode: string;
  timezone: string;
  lat: number;
  lng: number;
}

export interface CategoryDto {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  displayOrder: number;
  depositMinimum: number;
  requiresIdVerifyAbove: number | null;
  children: CategoryDto[];
}

export interface ItemSummaryDto {
  id: string;
  title: string;
  dailyRate: number;
  depositAmount: number;
  bookingType: "instant" | "request";
  avgRating: number | null;
  reviewCount: number;
  primaryPhotoUrl: string | null;
  cityId: string;
  categoryId: string;
  supplierId: string;
}

export interface ItemSearchParams {
  cityId?: string;
  categoryId?: string;
  start?: string;
  end?: string;
  maxDailyRate?: number;
  page?: number;
  pageSize?: number;
}

export async function getCities(): Promise<CityDto[]> {
  const client = createApiClient();
  const res = await client.get("cities").json<ApiResponse<CityDto[]>>();
  return res.data ?? [];
}

export async function getCategories(): Promise<CategoryDto[]> {
  const client = createApiClient();
  const res = await client.get("categories").json<ApiResponse<CategoryDto[]>>();
  return res.data ?? [];
}

export async function searchItems(params: ItemSearchParams): Promise<PagedResult<ItemSummaryDto>> {
  const client = createApiClient();
  const searchParams = new URLSearchParams();
  if (params.cityId) searchParams.set("cityId", params.cityId);
  if (params.categoryId) searchParams.set("categoryId", params.categoryId);
  if (params.start) searchParams.set("start", params.start);
  if (params.end) searchParams.set("end", params.end);
  if (params.maxDailyRate) searchParams.set("maxDailyRate", params.maxDailyRate.toString());
  searchParams.set("page", (params.page ?? 1).toString());
  searchParams.set("pageSize", (params.pageSize ?? 20).toString());
  const res = await client.get(`items?${searchParams}`).json<ApiResponse<PagedResult<ItemSummaryDto>>>();
  return res.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0, hasNextPage: false };
}

export interface PhotoDto {
  id: string;
  url: string;
  isPrimary: boolean;
  displayOrder: number;
}

export interface ItemDetailDto {
  id: string;
  title: string;
  description: string;
  specs: string | null;
  dailyRate: number;
  depositAmount: number;
  bufferDays: number;
  bookingType: "instant" | "request";
  avgRating: number | null;
  reviewCount: number;
  cityId: string;
  cityName: string;
  categoryId: string;
  categoryName: string;
  supplierId: string;
  supplierBusinessName: string | null;
  supplierVerificationLevel: string | null;
  photos: PhotoDto[];
}

export async function getItem(id: string): Promise<ItemDetailDto | null> {
  try {
    const client = createApiClient();
    const res = await client.get(`items/${id}`).json<ApiResponse<ItemDetailDto>>();
    return res.data;
  } catch {
    return null;
  }
}

export async function checkAvailability(id: string, start: string, end: string): Promise<boolean> {
  try {
    const client = createApiClient();
    const res = await client.get(`items/${id}/availability?start=${start}&end=${end}`).json<ApiResponse<boolean>>();
    return res.data ?? false;
  } catch {
    return false;
  }
}
