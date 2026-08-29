"use client";
import type { CityDto, CategoryDto, ItemSearchParams } from "@/lib/api/catalog";

interface Props {
  filters: ItemSearchParams;
  cities: CityDto[];
  categories: CategoryDto[];
  onChange: (f: Partial<ItemSearchParams>) => void;
}

export function BrowseFilters({ filters, cities, categories, onChange }: Props) {
  return (
    <div className="bg-neutral-50 rounded-2xl p-6 border border-neutral-100 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-2">
      <div>
        <label className="text-xs font-medium text-neutral-500 uppercase tracking-wider block mb-1.5">
          City
        </label>
        <select
          value={filters.cityId ?? ""}
          onChange={e => onChange({ cityId: e.target.value || undefined })}
          className="w-full h-10 px-3 bg-white border border-neutral-200 rounded-lg text-sm text-neutral-800 focus:outline-none focus:border-primary-500"
        >
          <option value="">All cities</option>
          {cities.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs font-medium text-neutral-500 uppercase tracking-wider block mb-1.5">
          Category
        </label>
        <select
          value={filters.categoryId ?? ""}
          onChange={e => onChange({ categoryId: e.target.value || undefined })}
          className="w-full h-10 px-3 bg-white border border-neutral-200 rounded-lg text-sm text-neutral-800 focus:outline-none focus:border-primary-500"
        >
          <option value="">All categories</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs font-medium text-neutral-500 uppercase tracking-wider block mb-1.5">
          Max daily rate
        </label>
        <input
          type="number"
          placeholder="e.g. 50"
          value={filters.maxDailyRate ?? ""}
          onChange={e => onChange({ maxDailyRate: e.target.value ? Number(e.target.value) : undefined })}
          className="w-full h-10 px-3 bg-white border border-neutral-200 rounded-lg text-sm focus:outline-none focus:border-primary-500"
        />
      </div>
      <div className="flex items-end">
        <button
          onClick={() =>
            onChange({
              cityId: undefined,
              categoryId: undefined,
              maxDailyRate: undefined,
              start: undefined,
              end: undefined,
            })
          }
          className="w-full h-10 text-sm font-medium text-neutral-500 hover:text-red-500 border border-neutral-200 rounded-lg transition-colors"
        >
          Clear filters
        </button>
      </div>
    </div>
  );
}
