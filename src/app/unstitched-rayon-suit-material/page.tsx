import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Women's Unstitched Rayon Suit Material",
  description:
    "Soft-drape 140 GSM viscose & slub rayon unstitched suit sets with zari neckline & printed dupatta at R K & Sons, Tanda.",
  path: "/unstitched-rayon-suit-material",
});

export default function UnstitchedRayonSuitsPage() {
  return <CategoryPageView categorySlug="unstitched-rayon-suit-material" />;
}

