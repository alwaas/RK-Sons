import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Men's Kurta Pajama Sets & Pure Cotton Kurta Cloth",
  description:
    "Festive and daily-wear cotton-linen kurta pajama sets and 4.50m unstitched kurta-pajama fabrics from R K & Sons, Tanda.",
  alternates: { canonical: "/mens-kurta-pajama" },
};

export default function MensKurtaPajamaPage() {
  return <CategoryPageView categorySlug="mens-kurta-pajama" />;
}
