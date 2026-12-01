import { ProductGridSkeleton } from "@/components/ProductGridSkeleton";

export default function HomeLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <div className="grid items-center gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div className="h-6 w-52 animate-pulse rounded-full bg-ivory-200 dark:bg-ink-700/40" />
          <div className="h-12 w-full animate-pulse rounded-2xl bg-ivory-200 dark:bg-ink-700/40" />
          <div className="h-20 w-4/5 animate-pulse rounded-2xl bg-ivory-200 dark:bg-ink-700/40" />
          <div className="flex gap-3">
            <div className="h-12 w-40 animate-pulse rounded-xl bg-ivory-200 dark:bg-ink-700/40" />
            <div className="h-12 w-44 animate-pulse rounded-xl bg-ivory-200 dark:bg-ink-700/40" />
          </div>
        </div>
        <div className="aspect-[16/10] w-full animate-pulse rounded-3xl bg-ivory-200 lg:col-span-6 dark:bg-ink-700/40" />
      </div>
      <ProductGridSkeleton count={4} />
    </div>
  );
}

