"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Eye, EyeOff, Star, Tag, Camera } from "lucide-react";
import { getSupplierListings, toggleListingActive, createListing } from "@/lib/api/supplier";
import { PhotoManager } from "./photo-manager";
import { getCities, getCategories } from "@/lib/api/catalog";
import type { UserSession } from "@/types/auth";
import type { CreateItemRequest } from "@/lib/api/supplier";
import { toast } from "sonner";
import Link from "next/link";

export function SupplierListingsClient({ user }: { user: UserSession }) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<CreateItemRequest>>({ bookingType: "instant", bufferDays: 1 });
  const [photoItemId, setPhotoItemId] = useState<string | null>(null);

  const { data: listingsPage, isLoading } = useQuery({
    queryKey: ["supplier-listings", user.userId],
    queryFn: () => getSupplierListings(user.accessToken),
  });
  const { data: cities = [] } = useQuery({ queryKey: ["cities"], queryFn: getCities });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: getCategories });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      toggleListingActive(user.accessToken, id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["supplier-listings"] }),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateItemRequest) => createListing(user.accessToken, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["supplier-listings"] });
      setShowForm(false);
      setForm({ bookingType: "instant", bufferDays: 1 });
      toast.success("Listing created.");
    },
    // Without this a failed request is completely silent: the button appears to do
    // nothing at all, which is exactly how a server error presented to suppliers.
    onError: (e: Error) => toast.error(e.message || "Could not create the listing."),
  });

  const flatCategories = categories.flatMap(c => [c, ...(c.children ?? [])]);
  const listings = listingsPage?.items ?? [];
  const photoItem = listings.find(i => i.id === photoItemId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Previously a bare `return`, so an incomplete form also looked like a dead button.
    const missing = [
      [!form.title, "a title"],
      [!form.description, "a description"],
      [!form.dailyRate, "a daily rate"],
      [!form.cityId, "a city"],
      [!form.categoryId, "a category"],
    ].filter(([isMissing]) => isMissing).map(([, label]) => label as string);

    if (missing.length > 0) {
      toast.error(`Still needed: ${missing.join(", ")}.`);
      return;
    }

    createMutation.mutate(form as CreateItemRequest);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-neutral-900">Listings</h1>
          <p className="mt-1 text-neutral-500">{listings.length} item{listings.length !== 1 ? "s" : ""} listed</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-700 text-white rounded-xl text-sm font-medium hover:bg-primary-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add listing
        </button>
      </div>

      {/* New listing form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-primary-200 p-6 mb-8 space-y-4">
          <h2 className="font-display font-semibold text-neutral-900">New listing</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-neutral-500 mb-1">Title</label>
              <input
                value={form.title ?? ""}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. LG 32&quot; Ultrawide Monitor"
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary-400"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-neutral-500 mb-1">Description</label>
              <textarea
                value={form.description ?? ""}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={3}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary-400 resize-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Daily rate ($)</label>
              <input
                type="number" min="1" step="0.01"
                value={form.dailyRate ?? ""}
                onChange={e => setForm(f => ({ ...f, dailyRate: parseFloat(e.target.value) }))}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary-400"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Deposit ($)</label>
              <input
                type="number" min="0" step="0.01"
                value={form.depositAmount ?? ""}
                onChange={e => setForm(f => ({ ...f, depositAmount: parseFloat(e.target.value) }))}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary-400"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">City</label>
              <select
                value={form.cityId ?? ""}
                onChange={e => setForm(f => ({ ...f, cityId: e.target.value }))}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary-400"
                required
              >
                <option value="">Select city…</option>
                {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Category</label>
              <select
                value={form.categoryId ?? ""}
                onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary-400"
                required
              >
                <option value="">Select category…</option>
                {flatCategories.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.parentId ? `  └ ${c.name}` : c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Booking type</label>
              <select
                value={form.bookingType ?? "instant"}
                onChange={e => setForm(f => ({ ...f, bookingType: e.target.value as "instant" | "request" }))}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary-400"
              >
                <option value="instant">Instant</option>
                <option value="request">Request to book</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">Buffer days between rentals</label>
              <input
                type="number" min="0" max="7"
                value={form.bufferDays ?? 1}
                onChange={e => setForm(f => ({ ...f, bufferDays: parseInt(e.target.value) }))}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary-400"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-5 py-2.5 bg-primary-700 text-white rounded-xl text-sm font-medium hover:bg-primary-800 disabled:opacity-50 transition-colors"
            >
              {createMutation.isPending ? "Creating…" : "Create listing"}
            </button>
            <button type="button" onClick={() => setShowForm(false)}
              className="px-5 py-2.5 border border-neutral-200 rounded-xl text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Listings grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-neutral-200 p-5 animate-pulse">
              <div className="h-40 bg-neutral-100 rounded-xl mb-4" />
              <div className="h-4 bg-neutral-100 rounded w-3/4 mb-2" />
              <div className="h-3 bg-neutral-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-neutral-200">
          <p className="text-5xl mb-4">📦</p>
          <p className="font-display font-semibold text-neutral-900">No listings yet</p>
          <p className="text-sm text-neutral-500 mt-1">Click &quot;Add listing&quot; to create your first item.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map(item => (
            <div key={item.id} className="bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-md transition-shadow">
              <div className="relative">
                {item.primaryPhotoUrl ? (
                  <img src={item.primaryPhotoUrl} alt={item.title} className="w-full h-44 object-cover" />
                ) : (
                  <div className="w-full h-44 bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center">
                    <span className="text-4xl">📦</span>
                  </div>
                )}
                <button
                  onClick={() => toggleMutation.mutate({ id: item.id, isActive: !item.isActive })}
                  className={`absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    item.isActive
                      ? "bg-green-100 text-green-700 hover:bg-red-100 hover:text-red-700"
                      : "bg-neutral-100 text-neutral-600 hover:bg-green-100 hover:text-green-700"
                  }`}
                >
                  {item.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {item.isActive ? "Live" : "Hidden"}
                </button>
              </div>
              <div className="p-4">
                <h3 className="font-display font-semibold text-neutral-900 truncate">{item.title}</h3>
                <div className="flex items-center gap-3 mt-2 text-xs text-neutral-500">
                  <span className="flex items-center gap-1"><Tag className="w-3 h-3" />{item.bookingType}</span>
                  {item.avgRating && (
                    <span className="flex items-center gap-1"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />{item.avgRating.toFixed(1)}</span>
                  )}
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-lg font-display font-bold text-neutral-900">${item.dailyRate}<span className="text-xs font-normal text-neutral-500">/day</span></span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPhotoItemId(item.id)}
                      className="flex items-center gap-1 text-xs text-neutral-500 hover:text-primary-700 transition-colors"
                      title="Manage photos"
                    >
                      <Camera className="w-3.5 h-3.5" /> Photos
                    </button>
                    <Link href={`/items/${item.id}`} className="text-xs text-primary-700 hover:underline">View →</Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {photoItemId && photoItem && (
        <PhotoManager
          user={user}
          itemId={photoItemId}
          itemTitle={photoItem.title}
          onClose={() => setPhotoItemId(null)}
        />
      )}
    </div>
  );
}
