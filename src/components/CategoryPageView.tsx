import React from "react";
import Link from "next/link";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { db } from "@/lib/db";

export async function CategoryPageView({
  categorySlug,
}: {
  categorySlug: string;
}) {
  const [categories, products] = await Promise.all([
    db.getCategories(),
    db.getProducts({ categorySlug }),
  ]);

  const category =
    categories.find((c) => c.slug === categorySlug) || categories[0];

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://rkandsons.in";
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${siteUrl}/shop` },
      {
        "@type": "ListItem",
        position: 3,
        name: category.name,
        item: `${siteUrl}${category.route}`,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-ink-500 dark:text-ink-300">
        <Link href="/" className="hover:text-maroon-600">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/shop" className="hover:text-maroon-600">Shop</Link>
        <span className="mx-2">/</span>
        <span className="font-semibold text-ink-900 dark:text-ivory-100">{category.name}</span>
      </nav>

      <header className="mb-8 rounded-3xl border border-ivory-300 bg-white p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
        <p className="text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
          {category.department === "men"
            ? "Men's Clothing Department • 8887545425"
            : category.department === "women"
              ? "Women's / Girls' Department • 7860711856"
              : "Home Furnishings • R K & Sons"}
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink-900 sm:text-4xl dark:text-ivory-50">
          {category.name}
        </h1>
        <p className="mt-1 text-sm font-medium text-maroon-700 dark:text-gold-300">
          {category.nameHi}
        </p>
        <p className="mt-2 max-w-2xl text-sm text-ink-700 dark:text-ink-300">
          {category.description}
        </p>

        {/* Internal Cross-Category Links */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {categories
            .filter((c) => c.slug !== category.slug)
            .slice(0, 4)
            .map((other) => (
              <Link
                key={other.slug}
                href={other.route}
                className="rounded-full border border-ivory-300 bg-ivory-50 px-3 py-1 text-xs font-medium text-ink-700 hover:border-maroon-600 hover:text-maroon-600 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-200"
              >
                {other.name}
              </Link>
            ))}
          <Link
            href="/wholesale"
            className="rounded-full border border-gold-300 bg-gold-500/15 px-3 py-1 text-xs font-bold text-maroon-700 hover:bg-maroon-600 hover:text-white dark:text-gold-300"
          >
            Bulk / Wholesale (8–50 Mtr) →
          </Link>
        </div>
      </header>

      <CatalogBrowser
        products={products}
        categories={categories}
        initialCategory={category.slug}
        hideCategoryFilter
      />
    </div>
  );
}

