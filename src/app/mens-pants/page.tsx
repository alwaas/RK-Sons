import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Men's Pants & Formal Trouser Cloth",
  description:
    "Shop wrinkle-resistant formal trouser suiting cloth (1.30m) and stretch cotton chino pants at R K & Sons, Tanda. Pan-India delivery.",
  path: "/mens-pants",
  image: "/images/products/mens-pants.jpg",
});

export default function MensPantsPage() {
  return <CategoryPageView categorySlug="mens-pants" />;
}
