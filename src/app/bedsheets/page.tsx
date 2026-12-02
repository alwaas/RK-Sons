import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Pure Cotton King & Double Bedsheets with Pillow Covers",
  description:
    "Colorfast 160–180 TC Jaipuri & Sanganeri pure cotton bedsheets with 2 matching pillow covers. Free delivery ₹999+.",
  path: "/bedsheets",
});

export default function BedsheetsPage() {
  return <CategoryPageView categorySlug="bedsheets" />;
}
