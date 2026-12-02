import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Men's Cotton Shirts & Linen Shirting Cloth",
  description:
    "Breathable pure Oxford cotton men's shirts and 2.25m linen-cotton shirting cloth from R K & Sons, Tanda, Ambedkar Nagar.",
  path: "/mens-cotton-shirts",
  image: "/images/products/mens-shirt-oxford.jpg",
});

export default function MensShirtsPage() {
  return <CategoryPageView categorySlug="mens-cotton-shirts" />;
}
