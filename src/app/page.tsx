import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Layers,
  MapPin,
  MessageCircle,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { HomeShowcaseTabs } from "@/components/HomeShowcaseTabs";
import { ProductCard } from "@/components/ProductCard";
import { RecentlyViewedShelf } from "@/components/RecentlyViewedShelf";
import { db } from "@/lib/db";
import { buildWhatsAppUrl } from "@/lib/pricing";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "R K & Sons | Pure Cotton Suits, Men's Wear & Bedsheets — Tanda, U.P.",
  description:
    "Shop pure cotton & rayon unstitched suits, men's formal pants, shirts, kurta-pajama sets, and 180 TC cotton bedsheets from R K & Sons, Tanda. Free shipping ₹999+, Tanda COD & Wholesale 8–50 Mtr.",
  path: "/",
});

export default async function HomePage() {
  const [categories, products, settings, banners] = await Promise.all([
    db.getCategories(),
    db.getProducts(),
    db.getSettings(),
    db.getBanners(),
  ]);

  const heroBanner = banners.find((b) => b.isActive && b.placement === "hero");
  const promoBanner = banners.find(
    (b) => b.isActive && (b.placement === "festival" || b.placement === "mid-page")
  );

  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);

  return (
    <div>
      {/* 1. Full-Bleed Editorial Lookbook Hero */}
      <section className="relative overflow-hidden bg-[#220910] text-ivory-50">
        <div className="relative mx-auto max-w-7xl">
          <div className="grid min-h-[460px] items-center lg:min-h-[540px] lg:grid-cols-12">
            {/* Editorial Copy */}
            <div className="relative z-10 min-w-0 space-y-5 px-4 py-10 sm:px-8 sm:py-12 lg:col-span-6 lg:py-16">
              <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] sm:tracking-[0.22em] text-gold-300">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                Pure Cotton • Rayon • Handloom Heritage
              </p>

              <h1 className="font-serif text-[28px] font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[54px]">
                {heroBanner?.title || settings.heroTitle}
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-ivory-200/95 sm:text-base">
                {heroBanner?.subtitle || settings.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={heroBanner?.ctaLink || settings.heroCtaLink}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gold-500 px-7 text-sm font-bold text-ink-900 shadow-lg transition hover:bg-gold-300"
                >
                  {heroBanner?.ctaText || settings.heroCtaText}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/unstitched-cotton-suit-material"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-ivory-200/40 px-6 text-sm font-semibold text-ivory-50 transition hover:bg-white/10"
                >
                  Women&apos;s Suits
                </Link>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-1 pt-3 text-xs text-ivory-200/85">
                <span>• Free Shipping ₹{settings.freeShippingThreshold}+</span>
                <span>• Verified Full Cut Lengths</span>
                <span>• Pan-India Delivery</span>
              </div>
            </div>

            {/* Clean Atmospheric Photography */}
            <div className="relative min-w-0 h-64 sm:h-80 lg:col-span-6 lg:h-[540px]">
              <Image
                src={heroBanner?.imageUrl || "/images/hero-banner.jpg"}
                alt="R K & Sons Heritage Indian Fabrics & Clothing Collection"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#220910] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#220910] lg:via-[#220910]/20 lg:to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Department (Mobile Story Strip + Editorial Cards) */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-maroon-600 dark:text-gold-300">
              Explore Collections
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-semibold text-maroon-600 hover:underline dark:text-gold-300"
          >
            All Categories →
          </Link>
        </div>

        {/* Mobile Story Circles */}
        <div className="mt-5 flex gap-4 overflow-x-auto no-scrollbar pb-2 sm:hidden">
          {categories.map((cat) => (
            <Link
              key={`mob-${cat.id}`}
              href={cat.route}
              className="flex w-20 shrink-0 flex-col items-center text-center"
            >
              <div className="relative h-[72px] w-[72px] overflow-hidden rounded-full border-2 border-maroon-600/30 p-0.5">
                <div className="relative h-full w-full overflow-hidden rounded-full bg-ivory-200">
                  <Image
                    src={cat.imageUrl}
                    alt={cat.name}
                    fill
                    sizes="72px"
                    className="object-cover"
                  />
                </div>
              </div>
              <span className="mt-1.5 line-clamp-2 text-[11px] font-semibold leading-tight text-ink-900 dark:text-ivory-100">
                {cat.name.replace("Women's ", "").replace("Men's ", "")}
              </span>
            </Link>
          ))}
        </div>

        {/* Desktop & Tablet Editorial Category Grid */}
        <div className="mt-6 hidden gap-4 sm:grid sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={cat.route}
              className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-ivory-200 shadow-card dark:bg-[#201B18]"
            >
              <Image
                src={cat.imageUrl}
                alt={cat.name}
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 33vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                <p className="text-[11px] font-medium text-gold-300">{cat.nameHi}</p>
                <h3 className="font-serif text-lg font-bold leading-snug">
                  {cat.name}
                </h3>
                <span className="mt-1 inline-block text-xs font-semibold text-ivory-200 group-hover:underline">
                  Explore →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Tabbed Curated Showcase */}
      <HomeShowcaseTabs products={products} />

      {/* 4. Dynamic Admin Festival / Offer Banner */}
      {(promoBanner || settings.promoBannerActive) && (
        <section className="cv-auto mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-maroon-800 via-maroon-700 to-[#4E1221] px-6 py-9 text-ivory-50 shadow-lg sm:px-10 sm:py-12">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl space-y-2">
                <span className="inline-block rounded-full bg-gold-500 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-ink-900">
                  Festive &amp; Bundle Offer
                </span>
                <h2 className="font-serif text-2xl font-bold sm:text-4xl">
                  {promoBanner?.title || settings.promoBannerTitle}
                </h2>
                <p className="text-sm text-ivory-200 sm:text-base">
                  {promoBanner?.subtitle || settings.promoBannerSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-2xl border border-dashed border-gold-300 bg-maroon-900/60 px-5 py-3 text-center">
                  <p className="text-[10px] uppercase tracking-widest text-gold-300">
                    Use Code
                  </p>
                  <p className="font-mono text-lg font-bold tracking-widest text-white">
                    {settings.promoBannerCode}
                  </p>
                </div>
                <Link
                  href={promoBanner?.ctaLink || "/shop"}
                  className="inline-flex h-12 items-center rounded-full bg-gold-500 px-7 text-sm font-bold text-ink-900 hover:bg-gold-300"
                >
                  {promoBanner?.ctaText || "Shop Offer →"}
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. The R K & Sons Craft & Fabric Standard */}
      <section className="cv-auto mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-ivory-300 bg-white p-6 shadow-card sm:p-10 dark:border-ink-700/60 dark:bg-[#201B18]">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-maroon-600 dark:text-gold-300">
              The R K &amp; Sons Standard
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
              Why Families Choose Our Fabrics Across India
            </h2>
            <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">
              Born in Tanda&apos;s renowned handloom textile belt, every metre is checked for yarn purity, colorfast dyeing, and generous tailoring allowance.
            </p>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Layers,
                title: "60×60 Pure Cambric",
                desc: "Breathable, skin-friendly cotton suits & shirts woven for Indian weather.",
              },
              {
                icon: Ruler,
                title: "True Full Cut Lengths",
                desc: "Full 2.50m + 2.50m unstitched suits & 1.30m wide-width trouser cuts.",
              },
              {
                icon: Award,
                title: "Colorfast Tested",
                desc: "Minimal shrinkage and lasting dyes across bedsheets, kurtas, and prints.",
              },
              {
                icon: ShieldCheck,
                title: "Direct Store Value",
                desc: "Honest pricing without middlemen markups — plus stylist help on WhatsApp.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-ivory-200 bg-ivory-50/70 p-4 dark:border-ink-700/50 dark:bg-[#292320]"
              >
                <item.icon className="h-6 w-6 text-maroon-600 dark:text-gold-300" />
                <h3 className="mt-3 text-sm font-bold text-ink-900 dark:text-ivory-100">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-600 dark:text-ink-300">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. New Arrivals Strip */}
      <section className="cv-auto mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-maroon-600 dark:text-gold-300">
              Just Landed
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
              New Arrivals
            </h2>
          </div>
          <Link
            href="/shop?sort=newest"
            className="text-sm font-semibold text-maroon-600 hover:underline dark:text-gold-300"
          >
            View New →
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. Wholesale / Bulk Thaan Strip (8–50 Mtr) */}
      <section className="cv-auto mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-gold-300/60 bg-gradient-to-r from-[#2D0B14] to-maroon-700 p-6 text-ivory-50 shadow-card sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-2xl space-y-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-ink-900">
              Shopkeepers • Boutiques • Shadi Bulk
            </span>
            <h2 className="font-serif text-2xl font-bold sm:text-3xl">
              Wholesale &amp; Bulk Fabric Rates (8 Mtr – 50 Mtr+)
            </h2>
            <p className="text-xs text-ivory-200 sm:text-sm">
              Need full thaans or multi-metre fabric cuts? Order from 8 Metres minimum up to 50+ Metres with up to 25% tiered wholesale savings &amp; GST/Bilty dispatch.
            </p>
          </div>
          <Link
            href="/wholesale"
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-gold-500 px-6 text-sm font-bold text-ink-900 shadow-md transition hover:bg-gold-300"
          >
            Open Wholesale Desk →
          </Link>
        </div>
      </section>

      {/* 8. Recently Viewed Products (Client-Side Personalization) */}
      <RecentlyViewedShelf products={products} />

      {/* 9. Showroom Photos, Real Customers & Testimonials */}
      <section className="cv-auto mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-maroon-600 dark:text-gold-300">
              Trusted Since Generations
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
              Visit Our Tanda Showroom &amp; Buyer Stories
            </h2>
          </div>
          <Link
            href="/about"
            className="text-sm font-semibold text-maroon-600 hover:underline dark:text-gold-300"
          >
            Explore Showroom &amp; Story →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <figure className="overflow-hidden rounded-3xl border border-ivory-300 bg-white shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <div className="relative aspect-[4/3] w-full bg-ivory-100">
              <Image
                src="/images/showroom-tanda.jpg"
                alt="R K & Sons Heritage Showroom Interior — Chintaura Mubarakpur Road, Tanda"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                loading="lazy"
                className="object-cover"
              />
            </div>
            <figcaption className="p-4 sm:p-5">
              <p className="font-serif text-lg font-bold text-ink-900 dark:text-ivory-50">
                R K &amp; Sons Flagship Counter — Tanda (224190)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-600 dark:text-ink-300">
                Fresh stacks of pure cambric suits, men&apos;s suiting rolls, kurta fabrics &amp; 180 TC bedsheets checked carefully before every parcel leaves Tanda.
              </p>
            </figcaption>
          </figure>

          <figure className="overflow-hidden rounded-3xl border border-ivory-300 bg-white shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <div className="relative aspect-[4/3] w-full bg-ivory-100">
              <Image
                src="/images/customer-trust.jpg"
                alt="Happy families and boutique buyers inspecting pure cotton suits at R K & Sons"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                loading="lazy"
                className="object-cover"
              />
            </div>
            <figcaption className="p-4 sm:p-5">
              <p className="font-serif text-lg font-bold text-ink-900 dark:text-ivory-50">
                Chosen by Families &amp; Boutique Owners
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-600 dark:text-ink-300">
                Honest cut measurements (full 2.50m top/salwar + 1.30m trouser width) with Pan-India prepaid &amp; 8–50 Mtr wholesale bilty support.
              </p>
            </figcaption>
          </figure>
        </div>

        {/* Verified Customer Testimonials */}
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              name: "Sunita Verma",
              city: "Tanda, Ambedkar Nagar",
              tag: "Verified Buyer • Pure Cambric Suit",
              quote:
                "Ghar ki ladies ne silai karwayi — 2.50m pura cut mila aur mulmul dupatta bahut naram hai. Pehli wash ke baad bhi rang bilkul fast hai.",
            },
            {
              name: "Aarav Verma",
              city: "Tanda, U.P.",
              tag: "Verified Buyer • Formal Trouser Cloth",
              quote:
                "Tailor ne kaha bada panna 1.30m cut ekdum genuine hai. Poore din office me pant bilkul wrinkle-free rehti hai.",
            },
            {
              name: "Sandeep Awasthi",
              city: "Akbarpur (Wholesale 24 Mtr)",
              tag: "Wholesale Partner • Cotton Lots",
              quote:
                "Hamari dukan ke liye 24 Mtr assorted cotton lot liya tha — 20% bulk slab rate aur same-day Tanda bilty mil gayi.",
            },
          ].map((rev) => (
            <div
              key={rev.name}
              className="rounded-2xl border border-ivory-300 bg-white p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
            >
              <div className="flex items-center gap-0.5 text-gold-500">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="h-3.5 w-3.5 fill-current" />
                ))}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-ink-700 dark:text-ink-300">
                &ldquo;{rev.quote}&rdquo;
              </p>
              <p className="mt-3 text-xs font-bold text-ink-900 dark:text-ivory-100">
                {rev.name} • <span className="font-normal text-ink-500">{rev.city}</span>
              </p>
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                ✓ {rev.tag}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            {
              icon: ShieldCheck,
              title: "Razorpay Protected",
              desc: "UPI, GPay, PhonePe, Cards & Netbanking",
            },
            {
              icon: Truck,
              title: `Free Delivery ₹${settings.freeShippingThreshold}+`,
              desc: `Flat ₹${settings.standardShippingFee} below ₹${settings.freeShippingThreshold} Pan-India`,
            },
            {
              icon: RefreshCw,
              title: "7-Day Easy Exchange",
              desc: "Simple return on unused, unstitched items",
            },
            {
              icon: MessageCircle,
              title: "Personal Fabric Help",
              desc: `Men: ${settings.phoneMen} • Women: ${settings.phoneWomen}`,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
            >
              <item.icon className="h-5 w-5 text-maroon-600 dark:text-gold-300" />
              <h3 className="mt-2.5 text-sm font-bold text-ink-900 dark:text-ivory-100">
                {item.title}
              </h3>
              <p className="mt-0.5 text-xs text-ink-500 dark:text-ink-300">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-ivory-300 bg-white px-5 py-4 sm:flex-row sm:items-center dark:border-ink-700/60 dark:bg-[#201B18]">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-ink-700 dark:text-ink-300">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-maroon-600 dark:text-gold-300" />
            <span>
              <strong>Flagship Store:</strong> {settings.address} — {settings.pincode} (Local COD eligible in Tanda area)
            </span>
          </div>
          <div className="flex flex-wrap shrink-0 gap-2">
            <Link
              href="/guides"
              className="rounded-xl border border-ivory-300 px-3.5 py-2 text-xs font-bold hover:bg-ivory-100 dark:border-ink-700"
            >
              Fabric Guides
            </Link>
            <a
              href={buildWhatsAppUrl(
                settings.whatsappPrimary,
                "Namaste R K & Sons! I would like assistance choosing fabrics."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#166534]"
            >
              WhatsApp Stylist
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
