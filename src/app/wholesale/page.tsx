import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { WholesaleClient } from "@/components/WholesaleClient";
import { db } from "@/lib/db";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Wholesale & Bulk Fabric Orders (8–50 Metres) | R K & Sons Tanda",
  description:
    "Order pure cotton suits, men's trouser & shirting cloth, kurta-pajama fabric, and bedsheets in wholesale from 8 Metres up to 50+ Metres slabs directly from R K & Sons, Tanda.",
  alternates: { canonical: "/wholesale" },
};

export default async function WholesalePage() {
  const products = await db.getProducts();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://rkandsons.in";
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

      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-ink-500">
            Loading Wholesale Catalog...
          </div>
        }
      >
        <WholesaleClient products={products} />
      </Suspense>
    </div>
  );
}

