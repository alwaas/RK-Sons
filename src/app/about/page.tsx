import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Phone, ShieldCheck, Sparkles } from "lucide-react";
import { STORE_INFO } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About Us — R K & Sons, Tanda (Ambedkar Nagar)",
  description:
    "Know R K & Sons on Chintaura Mubarakpur Road, Tanda, Ambedkar Nagar (224190). Trusted family store for pure cotton suits, men's wear, and bedsheets.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <header className="rounded-3xl border border-ivory-300 bg-white p-6 sm:p-8 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
        <p className="text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
          Our Story &amp; Showroom
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-ink-900 sm:text-4xl dark:text-ivory-50">
          About R K &amp; Sons — Tanda&apos;s Trusted Clothing &amp; Fabric Store
        </h1>
        <p className="mt-4 text-sm sm:text-base leading-relaxed text-ink-700 dark:text-ink-300">
          Situated in the textile heartland of <strong>Tanda, Ambedkar Nagar (Uttar Pradesh)</strong>,{" "}
          <strong>R K &amp; Sons</strong> brings honest pricing, verified fabric lengths, and comfortable Indian ethnic &amp; casual wear to families across Tanda and all over India.
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-ivory-300 bg-white p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
          <Sparkles className="h-6 w-6 text-maroon-600 dark:text-gold-300" />
          <h2 className="mt-3 font-serif text-xl font-bold">What We Specialize In</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-ink-700 dark:text-ink-300">
            <li>• Men&apos;s Formal &amp; Casual Pants / Trouser Cloth</li>
            <li>• Men&apos;s Pure Cotton &amp; Linen Shirts / Shirting</li>
            <li>• Men&apos;s Festive &amp; Daily Kurta-Pajama Sets &amp; Cloth</li>
            <li>• Women&apos;s Unstitched Pure Cotton &amp; Rayon Suits</li>
            <li>• King &amp; Double Cotton Bedsheets, Dohars &amp; Towels</li>
            <li>• Wholesale &amp; Wedding Bulk Cuts (8 Mtr – 50 Mtr+ Slabs)</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-ivory-300 bg-white p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
          <ShieldCheck className="h-6 w-6 text-maroon-600 dark:text-gold-300" />
          <h2 className="mt-3 font-serif text-xl font-bold">Why Families Trust Us</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-ink-700 dark:text-ink-300">
            <li>• Honest cut lengths (full 2.50m top/bottom on suits)</li>
            <li>• Transparent MRP &amp; sale pricing — no hidden charges</li>
            <li>• Dedicated Men&apos;s &amp; Women&apos;s WhatsApp support</li>
            <li>• Local COD in Tanda (224190) + Pan-India delivery</li>
          </ul>
        </div>
      </div>

      <section className="rounded-3xl border border-ivory-300 bg-white p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
        <h2 className="inline-flex items-center gap-2 font-serif text-2xl font-bold">
          <MapPin className="h-5 w-5 text-maroon-600" /> Store Address
        </h2>
        <p className="mt-2 text-sm text-ink-700 dark:text-ink-300">
          {STORE_INFO.address} — Pincode {STORE_INFO.pincode}
        </p>
        <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">
          <Phone className="mr-1 inline h-4 w-4 text-maroon-600" />
          Men&apos;s Dept: {STORE_INFO.phoneMen} | Women&apos;s/Girls&apos; Dept: {STORE_INFO.phoneWomen}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/shop" className="rounded-xl bg-maroon-600 px-5 py-2.5 text-sm font-bold text-white">
            Explore Products
          </Link>
          <Link href="/wholesale" className="rounded-xl border border-gold-300 bg-gold-500/15 px-5 py-2.5 text-sm font-bold text-maroon-700 dark:text-gold-300">
            Wholesale Desk (8–50 Mtr)
          </Link>
          <Link href="/contact" className="rounded-xl border border-ivory-300 px-5 py-2.5 text-sm font-bold">
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}
