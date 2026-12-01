import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Men's Cotton Shirts & Linen Shirting Cloth",
  description:
    "Breathable pure Oxford cotton men's shirts and 2.25m linen-cotton shirting cloth from R K & Sons, Tanda, Ambedkar Nagar.",
  alternates: { canonical: "/mens-cotton-shirts" },
};

export default function MensShirtsPage() {
  return <CategoryPageView categorySlug="mens-cotton-shirts" />;
}
