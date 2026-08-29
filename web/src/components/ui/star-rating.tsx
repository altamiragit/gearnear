import { Star } from "lucide-react";

export function StarRating({ rating, count }: { rating: number; count?: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          className={`w-4 h-4 ${i <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-neutral-200"}`}
        />
      ))}
      {count !== undefined && <span className="text-xs text-neutral-500 ml-1">({count})</span>}
    </div>
  );
}
