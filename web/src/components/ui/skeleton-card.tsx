export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-[0_4px_6px_-1px_rgb(0_0_0/0.07)]">
      <div className="aspect-[4/3] animate-pulse bg-neutral-200" />
      <div className="p-4 space-y-2">
        <div className="animate-pulse h-4 w-3/4 rounded bg-neutral-200" />
        <div className="animate-pulse h-3 w-1/2 rounded bg-neutral-200" />
        <div className="animate-pulse h-5 w-1/3 rounded bg-neutral-200 mt-3" />
      </div>
    </div>
  );
}
