import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Women's Unstitched Cotton Suit Material (3-Piece Sets)",
  description:
    "Buy 100% pure cambric & embroidered unstitched cotton suit material with 2.5m top, 2.5m bottom & mulmul dupatta at R K & Sons.",
  alternates: { canonical: "/unstitched-cotton-suit-material" },
};

export default function UnstitchedCottonSuitsPage() {
  return <CategoryPageView categorySlug="unstitched-cotton-suit-material" />;
}

