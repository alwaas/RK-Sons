import type { Metadata } from "next";
import Link from "next/link";
import { WholesaleClient } from "@/components/WholesaleClient";
import { db } from "@/lib/db";
import { buildPageMetadata, getSiteUrl } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Wholesale & Bulk Fabric Orders (8–50 Metres) — Direct from Tanda",
  description:
    "Order pure cotton suits, men's trouser & shirting cloth, kurta-pajama fabric, and bedsheets in wholesale from 8 Metres up to 50+ Metres slabs with 15–25% savings, 5% GST invoicing & pan-India transport.",
  path: "/wholesale",
  keywords: [
    "wholesale fabric Tanda",
    "bulk cotton suits India",
    "thaan kapda wholesale Ambedkar Nagar",
    "mens shirting suiting wholesale",
  ],
});

export default async function WholesalePage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; mode?: string }>;
}) {
  const [products, resolvedParams] = await Promise.all([
    db.getProducts(),
    searchParams,
  ]);

  const siteUrl = getSiteUrl();
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: "Wholesale & Bulk (8–50 Mtr)",
        item: `${siteUrl}/wholesale`,
      },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-ink-500 dark:text-ink-300">
          <Link href="/" className="hover:text-maroon-600">Home</Link>
          <span className="mx-2">/</span>
          <span className="font-semibold text-ink-900 dark:text-ivory-100">
            Wholesale &amp; Bulk (8–50 Mtr)
          </span>
        </nav>
      </div>

      <WholesaleClient
        products={products}
        preselectSlug={resolvedParams?.product || ""}
        initialMode={resolvedParams?.mode === "track" ? "track" : "builder"}
      />
    </div>
  );
}
