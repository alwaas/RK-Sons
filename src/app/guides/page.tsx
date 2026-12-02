import type { Metadata } from "next";
import Link from "next/link";
import { FabricCalculator } from "@/components/FabricCalculator";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Fabric & Styling Guides + Cloth Cut Calculator",
  description:
    "Helpful buying guides and fabric cut-length calculator from R K & Sons on choosing pure cotton suits, unstitched fabric cut lengths, kurta-pajama fabrics, and wholesale thaan orders.",
  path: "/guides",
});

const GUIDES = [
  {
    slug: "how-to-check-pure-cotton-suit-length",
    title: "Unstitched Suit Cut Guide: Why 2.50m Top + 2.50m Bottom Matters",
    summary:
      "A breakdown of standard Indian kurti, salwar, and palazzo fabric requirements so you never fall short at the tailor.",
    link: "/unstitched-cotton-suit-material",
    cta: "Browse Unstitched Cotton Suits →",
  },
  {
    slug: "cotton-vs-rayon-for-indian-summers",
    title: "Cambric Cotton vs 140 GSM Viscose Rayon — Which Should You Pick?",
    summary:
      "Breathable crispness of 60x60 cambric cotton for daily wear versus the flowing drape of heavy viscose rayon for festive occasions.",
    link: "/unstitched-rayon-suit-material",
    cta: "Compare Rayon Suits →",
  },
  {
    slug: "choosing-mens-trouser-cloth-and-kurta-fabrics",
    title: "Buying Trouser Cloth (1.30m Bada Panna) & Kurta Fabrics Online",
    summary:
      "Understand wide-width (58-inch) suiting cuts, slub cotton-linen kurtas, and easy wash-care instructions.",
    link: "/mens-kurta-pajama",
    cta: "Shop Men's Kurta Pajama →",
  },
  {
    slug: "wholesale-8-to-50-meter-fabric-buying",
    title: "Wholesale & Wedding Thaan Guide (8 Mtr – 50 Mtr Slabs)",
    summary:
      "How shopkeepers, boutiques, and wedding families save 15%–25% on bulk metre orders with transport & bilty dispatch from Tanda.",
    link: "/wholesale",
    cta: "Open Wholesale Desk →",
  },
];

export default function GuidesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
          R K &amp; Sons Knowledge Hub
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink-900 sm:text-4xl dark:text-ivory-50">
          Fabric &amp; Sizing Guides
        </h1>
        <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">
          Practical guides and an interactive metre calculator to help Indian families and boutique buyers choose the right cloth cut before ordering.
        </p>
      </header>

      <FabricCalculator />

      <div className="grid gap-6 md:grid-cols-2">
        {GUIDES.map((g) => (
          <article
            key={g.slug}
            className="flex flex-col rounded-3xl border border-ivory-300 bg-white p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
          >
            <h2 className="font-serif text-xl font-bold text-ink-900 dark:text-ivory-100">
              {g.title}
            </h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-700 dark:text-ink-300">
              {g.summary}
            </p>
            <Link
              href={g.link}
              className="mt-4 text-xs font-bold text-maroon-600 hover:underline dark:text-gold-300"
            >
              {g.cta}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
