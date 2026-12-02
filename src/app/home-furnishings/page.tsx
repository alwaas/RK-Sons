import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Home Furnishings — Cotton Dohars & Bath Towels",
  description:
    "Reversible mulmul cotton summer dohars and 450 GSM combed cotton bath towel sets from R K & Sons, Tanda.",
  path: "/home-furnishings",
  image: "/images/products/home-dohar.jpg",
});

export default function HomeFurnishingsPage() {
  return <CategoryPageView categorySlug="home-furnishings" />;
}
