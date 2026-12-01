import type { Metadata } from "next";
import Link from "next/link";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Products — Men's Wear, Unstitched Suits & Bedsheets",
  description:
    "Browse all products from R K & Sons, Tanda: Men's pants, cotton shirts, kurta-pajama, women's unstitched cotton & rayon suits, and pure cotton bedsheets.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; sort?: string }>;
}) {
  const params = await searchParams;
  const [categories, products] = await Promise.all([
    db.getCategories(),
    db.getProducts(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-ink-500 dark:text-ink-300">
        <Link href="/" className="hover:text-maroon-600">Home</Link>
        <span className="mx-2">/</span>
        <span className="font-semibold text-ink-900 dark:text-ivory-100">Shop All</span>
      </nav>

      <header className="mb-6">
        <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl dark:text-ivory-50">
          All Fabrics &amp; Clothing
        </h1>
        <p className="mt-1 text-sm text-ink-700 dark:text-ink-300">
          Pan-India delivery (Free above ₹999) • Cash on Delivery available in Tanda (224190)
        </p>
      </header>

      <CatalogBrowser
        products={products}
        categories={categories}
        initialCategory={params.category || "all"}
        initialQuery={params.q || ""}
        initialSort={params.sort || "featured"}
      />
    </div>
  );
}
