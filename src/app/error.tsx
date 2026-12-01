"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Storefront error boundary:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h1 className="mt-4 font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">
        We couldn&apos;t load this view right now. You can retry cleanly or return to our store home page.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-maroon-600 px-5 text-sm font-bold text-white hover:bg-maroon-700"
        >
          <RotateCcw className="h-4 w-4" />
          Try Again
        </button>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-xl border border-ivory-300 bg-white px-5 text-sm font-bold text-ink-900 hover:bg-ivory-100 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-100"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
