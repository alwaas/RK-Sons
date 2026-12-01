import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Men's Pants & Formal Trouser Cloth",
  description:
    "Shop wrinkle-resistant formal trouser suiting cloth (1.30m) and stretch cotton chino pants at R K & Sons, Tanda. Pan-India delivery.",
  alternates: { canonical: "/mens-pants" },
};

export default function MensPantsPage() {
  return <CategoryPageView categorySlug="mens-pants" />;
}
