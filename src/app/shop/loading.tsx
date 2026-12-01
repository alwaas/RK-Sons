import { ProductGridSkeleton } from "@/components/ProductGridSkeleton";

export default function ShopLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="h-4 w-36 animate-pulse rounded bg-ivory-200 dark:bg-ink-700/40" />
      <div className="h-10 w-72 animate-pulse rounded-xl bg-ivory-200 dark:bg-ink-700/40" />
      <div className="h-16 w-full animate-pulse rounded-2xl bg-ivory-200 dark:bg-ink-700/40" />
      <ProductGridSkeleton count={8} />
    </div>
  );
}
