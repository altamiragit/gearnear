import { Suspense } from "react";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import { BrowsePageInner } from "@/components/browse/browse-page-inner";

export default function BrowsePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      }
    >
      <BrowsePageInner />
    </Suspense>
  );
}
