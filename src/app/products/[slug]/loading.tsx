export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 h-4 w-64 animate-pulse rounded bg-ivory-200 dark:bg-ink-700/40" />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="aspect-[3/4] w-full animate-pulse rounded-3xl bg-ivory-200 lg:col-span-6 dark:bg-ink-700/40" />
        <div className="space-y-4 lg:col-span-6">
          <div className="h-6 w-40 animate-pulse rounded-full bg-ivory-200 dark:bg-ink-700/40" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-ivory-200 dark:bg-ink-700/40" />
          <div className="h-24 w-full animate-pulse rounded-2xl bg-ivory-200 dark:bg-ink-700/40" />
          <div className="h-14 w-full animate-pulse rounded-2xl bg-ivory-200 dark:bg-ink-700/40" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-ivory-200 dark:bg-ink-700/40" />
        </div>
      </div>
    </div>
  );
}
