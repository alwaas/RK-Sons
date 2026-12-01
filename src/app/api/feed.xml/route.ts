import { NextResponse } from "next/server";
import { STORE_INFO } from "@/lib/constants";
import { db } from "@/lib/db";

export const revalidate = 300;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://rkandsons.in"
  ).replace(/\/+$/, "");

  const products = (await db.getProducts()).filter((p) => p.isActive);

  const itemsXml = products
    .map((p) => {
      const productUrl = `${siteUrl}/products/${encodeURIComponent(p.slug)}`;
      const imgPath = p.images[0] || "/images/products/cotton-suit-jaipur.jpg";
      const imageUrl = imgPath.startsWith("http")
        ? imgPath
        : `${siteUrl}${imgPath.startsWith("/") ? "" : "/"}${imgPath}`;
      const availability = p.stock > 0 ? "in_stock" : "out_of_stock";
      const hasDiscount = p.mrp > p.price;

      return `    <item>
      <g:id>${escapeXml(p.sku || p.id)}</g:id>
      <g:title>${escapeXml(p.title)}</g:title>
      <g:description>${escapeXml(p.description)}</g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      <g:image_link>${escapeXml(imageUrl)}</g:image_link>
      <g:condition>new</g:condition>
      <g:availability>${availability}</g:availability>
      <g:price>${(hasDiscount ? p.mrp : p.price).toFixed(2)} INR</g:price>${
        hasDiscount
          ? `\n      <g:sale_price>${p.price.toFixed(2)} INR</g:sale_price>`
          : ""
      }
      <g:brand>${escapeXml(STORE_INFO.brandName)}</g:brand>
      <g:product_type>${escapeXml(p.categoryName)}</g:product_type>
      <g:material>${escapeXml(p.fabric)}</g:material>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${escapeXml(STORE_INFO.brandName)} Product Catalog</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Pure cotton &amp; rayon unstitched suits, men&apos;s wear &amp; handloom bedsheets from Tanda, U.P.</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
