export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse overflow-hidden rounded-2xl border border-ivory-300 bg-white dark:border-ink-700 dark:bg-[#201B18]"
        >
          <div className="aspect-[3/4] w-full bg-ivory-200 dark:bg-ink-700/40" />
          <div className="space-y-2 p-4">
            <div className="h-3 w-1/2 rounded bg-ivory-200 dark:bg-ink-700/40" />
            <div className="h-4 w-full rounded bg-ivory-200 dark:bg-ink-700/40" />
            <div className="h-5 w-1/3 rounded bg-ivory-200 dark:bg-ink-700/40" />
          </div>
        </div>
      ))}
    </div>
  );
}

