"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";
import { ItemCard } from "@/components/ui/item-card";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import { BrowseFilters } from "@/components/browse/browse-filters";
import { searchItems, getCities, getCategories } from "@/lib/api/catalog";
import type { ItemSearchParams } from "@/lib/api/catalog";

export function BrowsePageInner() {
  const searchParams = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState<ItemSearchParams>({
    cityId: searchParams.get("cityId") ?? undefined,
    categoryId: searchParams.get("categoryId") ?? undefined,
    page: 1,
    pageSize: 20,
  });

  const { data: results, isLoading } = useQuery({
    queryKey: ["items", filters],
    queryFn: () => searchItems(filters),
    placeholderData: prev => prev,
  });

  const { data: cities = [] } = useQuery({ queryKey: ["cities"], queryFn: getCities });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: getCategories });

  const cityName = (cityId: string) => cities.find(c => c.id === cityId)?.name ?? "";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-display font-bold text-neutral-900">
            {filters.cityId ? `Gear in ${cityName(filters.cityId)}` : "All gear"}
          </h1>
          {results && (
            <p className="mt-1 text-sm text-neutral-500">{results.totalCount} items available</p>
          )}
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 px-4 py-2.5 border border-neutral-200 rounded-xl text-sm font-medium text-neutral-700 hover:border-primary-300 hover:text-primary-700 transition-colors"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
        </button>
      </div>

      {/* Filters bar */}
      {showFilters && (
        <BrowseFilters
          filters={filters}
          cities={cities}
          categories={categories}
          onChange={f => setFilters(prev => ({ ...prev, ...f, page: 1 }))}
        />
      )}

      {/* Results grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-6">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
          : results?.items.map(item => (
              <ItemCard key={item.id} item={item} cityName={cityName(item.cityId)} />
            ))}
      </div>

      {/* Empty state */}
      {!isLoading && results?.items.length === 0 && (
        <div className="text-center py-24">
          <p className="text-6xl mb-4">🔍</p>
          <h3 className="text-lg font-display font-semibold text-neutral-900">No items found</h3>
          <p className="mt-2 text-neutral-500">
            Try adjusting your filters or choosing a different city.
          </p>
        </div>
      )}

      {/* Pagination */}
      {results && results.totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-12">
          {Array.from({ length: results.totalPages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setFilters(f => ({ ...f, page: p }))}
              className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                p === filters.page
                  ? "bg-primary-700 text-white"
                  : "border border-neutral-200 text-neutral-600 hover:border-primary-300"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
