"use client";
import { useRouter } from "next/navigation";
import type { CategoryDto } from "@/lib/api/catalog";

// Keyed by category slug. Entries for categories that are not currently active
// (baby-family, kitchen) are kept so the branch can be switched back on without a
// code change; unknown slugs fall back to 📦.
const CATEGORY_ICONS: Record<string, string> = {
  "work-productivity": "🖥️",
  ergonomics: "🪑",
  "audio-presentation": "🎙️",
  photography: "📷",
  "sports-outdoor": "⛷️",
  "baby-family": "🍼",
  kitchen: "🍳",
};

export function CategoryPills({ categories }: { categories: CategoryDto[] }) {
  const router = useRouter();

  return (
    <div className="overflow-x-auto -mx-4 px-4" style={{ scrollbarWidth: "none" }}>
      <div className="flex gap-3 w-max pb-2">
        <button
          onClick={() => router.push("/browse")}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-700 text-white text-sm font-medium whitespace-nowrap hover:bg-primary-800 transition-colors"
        >
          ✨ All gear
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => router.push(`/browse?categoryId=${cat.id}`)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-200 text-neutral-700 text-sm font-medium whitespace-nowrap hover:border-primary-300 hover:text-primary-700 hover:bg-primary-50 transition-all"
          >
            <span>{CATEGORY_ICONS[cat.slug] ?? "📦"}</span>
            {cat.name}
          </button>
        ))}
      </div>
    </div>
  );
}
