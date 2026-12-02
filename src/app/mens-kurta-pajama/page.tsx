import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Men's Kurta Pajama Sets & Pure Cotton Kurta Cloth",
  description:
    "Festive and daily-wear cotton-linen kurta pajama sets and 4.50m unstitched kurta-pajama fabrics from R K & Sons, Tanda.",
  path: "/mens-kurta-pajama",
  image: "/images/products/mens-kurta-ivory.jpg",
});

export default function MensKurtaPajamaPage() {
  return <CategoryPageView categorySlug="mens-kurta-pajama" />;
}
