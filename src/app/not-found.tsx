import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
        404 • Page Not Found
      </p>
      <h1 className="mt-2 font-serif text-4xl font-bold text-ink-900 dark:text-ivory-50">
        Sorry, we couldn&apos;t find that page
      </h1>
      <p className="mt-3 text-sm text-ink-600 dark:text-ink-300">
        The product or page may have moved. Browse our latest cotton suits, men&apos;s wear, or bedsheets below.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-xl bg-maroon-600 px-6 text-sm font-bold text-white"
        >
          Back to Home
        </Link>
        <Link
          href="/shop"
          className="inline-flex h-11 items-center rounded-xl border border-ivory-300 bg-white px-6 text-sm font-bold text-ink-900 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-100"
        >
          Browse All Products
        </Link>
      </div>
    </div>
  );
}
