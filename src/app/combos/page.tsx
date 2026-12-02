import type { Metadata } from "next";
import Link from "next/link";
import { CombosClient } from "@/components/CombosClient";
import { db } from "@/lib/db";
import { buildPageMetadata, getSiteUrl } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Value Combos & Family Fabric Packs",
  description:
    "Curated R K & Sons value bundles: Formal Office Shirt + Pant Cloth Combo, Festive Kurta + Unstitched Suit Pack, and Bedsheet + Dohar Sets.",
  path: "/combos",
});

export default async function CombosPage() {
  const products = await db.getProducts();
  const siteUrl = getSiteUrl();
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Value Combos", item: `${siteUrl}/combos` },
    ],
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-ink-500 dark:text-ink-300">
        <Link href="/" className="hover:text-maroon-600">Home</Link>
        <span className="mx-2">/</span>
        <span className="font-semibold text-ink-900 dark:text-ivory-100">Value Combos</span>
      </nav>

      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-maroon-600 dark:text-gold-300">
          Curated Bundles
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink-900 sm:text-4xl dark:text-ivory-50">
          Value Combos &amp; Gift Sets
        </h1>
        <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">
          Add matching outfits or home linen pairs in one click — all combos unlock FREE Pan-India delivery + extra coupon savings with{" "}
          <code className="font-mono font-bold">RKS10</code>.
        </p>
      </header>

      <CombosClient products={products} />
    </div>
  );
}

