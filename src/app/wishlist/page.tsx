import type { Metadata } from "next";
import Link from "next/link";
import { WishlistClient } from "@/components/WishlistClient";
import { db } from "@/lib/db";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "My Wishlist",
  description: "Saved cotton suits, men's wear, and bedsheets at R K & Sons.",
  path: "/wishlist",
  noIndex: true,
});

export default async function WishlistPage() {
  const products = await db.getProducts();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-ink-500 dark:text-ink-300">
        <Link href="/" className="hover:text-maroon-600">Home</Link>
        <span className="mx-2">/</span>
        <span className="font-semibold text-ink-900 dark:text-ivory-100">Wishlist</span>
      </nav>

      <header className="mb-6">
        <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl dark:text-ivory-50">
          Saved Wishlist
        </h1>
        <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">
          Your shortlisted R K &amp; Sons fabrics &amp; ethnic wear.
        </p>
      </header>

      <WishlistClient products={products} />
    </div>
  );
}

