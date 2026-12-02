import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Women's Unstitched Cotton Suit Material (3-Piece Sets)",
  description:
    "Buy 100% pure cambric & embroidered unstitched cotton suit material with 2.5m top, 2.5m bottom & mulmul dupatta at R K & Sons.",
  path: "/unstitched-cotton-suit-material",
  image: "/images/products/cotton-suit-jaipur.jpg",
});

export default function UnstitchedCottonSuitsPage() {
  return <CategoryPageView categorySlug="unstitched-cotton-suit-material" />;
}

