import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pure Cotton King & Double Bedsheets with Pillow Covers",
  description:
    "Colorfast 160–180 TC Jaipuri & Sanganeri pure cotton bedsheets with 2 matching pillow covers. Free delivery ₹999+.",
  alternates: { canonical: "/bedsheets" },
};

export default function BedsheetsPage() {
  return <CategoryPageView categorySlug="bedsheets" />;
}
