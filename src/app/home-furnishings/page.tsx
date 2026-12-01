import type { Metadata } from "next";
import { CategoryPageView } from "@/components/CategoryPageView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Home Furnishings — Cotton Dohars & Bath Towels",
  description:
    "Reversible mulmul cotton summer dohars and 450 GSM combed cotton bath towel sets from R K & Sons, Tanda.",
  alternates: { canonical: "/home-furnishings" },
};

export default function HomeFurnishingsPage() {
  return <CategoryPageView categorySlug="home-furnishings" />;
}
