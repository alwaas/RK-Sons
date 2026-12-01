import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Women's Unstitched Rayon Suit Material",
  description:
    "Soft-drape 140 GSM viscose & slub rayon unstitched suit sets with zari neckline & printed dupatta at R K & Sons, Tanda.",
  alternates: { canonical: "/unstitched-rayon-suit-material" },
};

export default function UnstitchedRayonSuitsPage() {
  return <CategoryPageView categorySlug="unstitched-rayon-suit-material" />;
}

