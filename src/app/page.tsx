import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { db } from "@/lib/db";
import { buildWhatsAppUrl } from "@/lib/pricing";

export const revalidate = 60;

export default async function HomePage() {
  const [categories, products, settings] = await Promise.all([
    db.getCategories(),
    db.getProducts(),
    db.getSettings(),
  ]);

  const featured = products.filter((p) => p.isFeatured).slice(0, 4);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);

  return (
    <div>
      {/* 1. Hero Banner (LCP Optimized) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ivory-50 via-ivory-100 to-ivory-200 dark:from-[#1D1816] dark:via-[#171311] dark:to-[#241B1D]">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-10 lg:py-16">
          <div className="space-y-5 lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 bg-gold-100/80 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-maroon-700 dark:bg-maroon-900/50 dark:text-gold-300">
              <Sparkles className="h-3.5 w-3.5 text-gold-600 dark:text-gold-300" />
              {settings.heroBadge}
            </span>

            <h1 className="font-serif text-3xl font-bold leading-[1.12] tracking-tight text-ink-900 sm:text-5xl dark:text-ivory-50">
              {settings.heroTitle}
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-ink-700 sm:text-base dark:text-ink-300">
              {settings.heroSubtitle}
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <Link
                href={settings.heroCtaLink}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-maroon-600 px-6 text-sm font-bold text-white shadow-md transition hover:bg-maroon-700"
              >
                {settings.heroCtaText}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsappPrimary,
                  "Namaste R K & Sons! Please share today's new suit & fabric collection."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-maroon-600/30 bg-white px-6 text-sm font-bold text-maroon-700 transition hover:bg-maroon-50 dark:border-gold-500/40 dark:bg-[#241F1C] dark:text-gold-300"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                Order / Inquiry on WhatsApp
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-ink-700 dark:text-ink-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Free Shipping ₹{settings.freeShippingThreshold}+
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                COD in Tanda (224190)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Pure Fabric Guarantee
              </span>
            </div>
          </div>

          <div className="relative lg:col-span-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-ivory-300 shadow-xl dark:border-ink-700">
              <Image
                src="/images/hero-banner.jpg"
                alt="R K & Sons Tanda — Unstitched cotton suits, men's kurta pajama, and trouser fabrics"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute bottom-3 left-3 right-3 rounded-2xl bg-white/90 p-3 backdrop-blur-md sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-xs dark:bg-[#1A1614]/90">
                <p className="text-[11px] font-bold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
                  Direct Showroom Store
                </p>
                <p className="text-xs font-semibold text-ink-900 dark:text-ivory-100">
                  Chintaura Mubarakpur Road, Tanda, U.P.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
              Browse Departments
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-semibold text-maroon-600 hover:underline dark:text-gold-300"
          >
            View All →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={cat.route}
              className="group relative overflow-hidden rounded-2xl border border-ivory-300 bg-white p-3 shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover dark:border-ink-700/60 dark:bg-[#201B18]"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-ivory-100 dark:bg-[#292320]">
                <Image
                  src={cat.imageUrl}
                  alt={cat.name}
                  fill
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="mt-3">
                <h3 className="text-sm font-bold text-ink-900 group-hover:text-maroon-600 sm:text-base dark:text-ivory-100 dark:group-hover:text-gold-300">
                  {cat.name}
                </h3>
                <p className="text-xs text-ink-500 dark:text-ink-300">
                  {cat.nameHi}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
              Handpicked Quality
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
              Featured Products
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-semibold text-maroon-600 hover:underline dark:text-gold-300"
          >
            See All →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {featured.map((product, idx) => (
            <ProductCard key={product.id} product={product} priority={idx < 2} />
          ))}
        </div>
      </section>

      {/* 4. Festive / Offer Banner */}
      {settings.promoBannerActive && (
        <section className="cv-auto mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-maroon-800 via-maroon-700 to-maroon-600 px-6 py-8 text-ivory-50 shadow-lg sm:px-10 sm:py-10">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl space-y-2">
                <span className="inline-block rounded-full bg-gold-500 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-ink-900">
                  Limited Time Store Offer
                </span>
                <h2 className="font-serif text-2xl font-bold sm:text-3xl">
                  {settings.promoBannerTitle}
                </h2>
                <p className="text-sm text-ivory-200 sm:text-base">
                  {settings.promoBannerSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-dashed border-gold-300 bg-maroon-900/50 px-4 py-2.5 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-gold-300">
                    Coupon Code
                  </p>
                  <p className="font-mono text-lg font-bold tracking-widest text-white">
                    {settings.promoBannerCode}
                  </p>
                </div>
                <Link
                  href="/shop"
                  className="inline-flex h-12 items-center rounded-xl bg-gold-500 px-6 text-sm font-bold text-ink-900 hover:bg-gold-300"
                >
                  Shop Offer →
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. New Arrivals */}
      <section className="cv-auto mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
              Fresh Stock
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

      {/* 6. Best Sellers */}
      <section className="cv-auto mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
              Customer Favorites
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
              Best Sellers
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-semibold text-maroon-600 hover:underline dark:text-gold-300"
          >
            Browse All →
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. Trust Badges */}
      <section className="cv-auto mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {[
            {
              icon: ShieldCheck,
              title: "100% Secure Payments",
              desc: "UPI, Cards & Netbanking via Razorpay + Tanda COD",
            },
            {
              icon: Truck,
              title: `Free Delivery ₹${settings.freeShippingThreshold}+`,
              desc: `Pan-India shipping. Flat ₹${settings.standardShippingFee} below ₹${settings.freeShippingThreshold}`,
            },
            {
              icon: RefreshCw,
              title: "7-Day Easy Exchange",
              desc: "Simple return/exchange on unused, unwashed items",
            },
            {
              icon: Sparkles,
              title: "Genuine Fabric Promise",
              desc: "Verified cut lengths & authentic cotton/rayon weaves",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-ivory-300 bg-white p-4 sm:p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
            >
              <item.icon className="h-7 w-7 text-maroon-600 dark:text-gold-300" />
              <h3 className="mt-3 text-sm sm:text-base font-bold text-ink-900 dark:text-ivory-100">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-500 dark:text-ink-300">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Local Tanda Storefront & Department Contacts */}
      <section className="cv-auto mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid gap-6 rounded-3xl border border-ivory-300 bg-white p-6 shadow-card sm:p-8 lg:grid-cols-2 dark:border-ink-700/60 dark:bg-[#201B18]">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-maroon-50 px-3 py-1 text-xs font-bold text-maroon-700 dark:bg-maroon-900/40 dark:text-gold-300">
              <MapPin className="h-3.5 w-3.5" /> Visit Our Showroom
            </span>
            <h2 className="font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
              R K &amp; Sons — Tanda, Ambedkar Nagar
            </h2>
            <p className="text-sm leading-relaxed text-ink-700 dark:text-ink-300">
              Located on <strong>Chintaura Mubarakpur Road, Tanda, Ambedkar Nagar, U.P. — 224190</strong>.
              Shop online from anywhere in India or enjoy local Cash on Delivery in Tanda and nearby pin codes.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/about"
                className="inline-flex h-11 items-center rounded-xl border border-ivory-300 px-5 text-sm font-semibold text-ink-900 hover:bg-ivory-100 dark:border-ink-700 dark:text-ivory-100"
              >
                About Our Store
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-11 items-center rounded-xl bg-maroon-600 px-5 text-sm font-semibold text-white hover:bg-maroon-700"
              >
                Contact &amp; Directions
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-ivory-200 bg-ivory-50 p-4 dark:border-ink-700 dark:bg-[#292320]">
              <p className="text-xs font-bold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
                Men&apos;s &amp; Support Desk
              </p>
              <p className="mt-1 text-lg font-bold text-ink-900 dark:text-ivory-100">
                +91 {settings.phoneMen}
              </p>
              <p className="mt-1 text-xs text-ink-500 dark:text-ink-300">
                Pants, Shirts, Kurta-Pajama &amp; Order Support
              </p>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsappPrimary,
                  "Namaste Men's Dept (R K & Sons)! I want to ask about men's wear."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp Men&apos;s Dept →
              </a>
            </div>

            <div className="rounded-2xl border border-ivory-200 bg-ivory-50 p-4 dark:border-ink-700 dark:bg-[#292320]">
              <p className="text-xs font-bold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
                Women&apos;s / Girls&apos; Dept
              </p>
              <p className="mt-1 text-lg font-bold text-ink-900 dark:text-ivory-100">
                +91 {settings.phoneWomen}
              </p>
              <p className="mt-1 text-xs text-ink-500 dark:text-ink-300">
                Unstitched Cotton &amp; Rayon Suits, Ethnic Wear
              </p>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsappWomen,
                  "Namaste Women's Dept (R K & Sons)! I want to ask about unstitched suits."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp Women&apos;s Dept →
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
