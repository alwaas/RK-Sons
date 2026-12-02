"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { Product } from "@/types/store";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

type TabKey = "featured" | "bestsellers" | "new" | "value";

export function HomeShowcaseTabs({ products }: { products: Product[] }) {
  const { lang } = useStore();
  const [activeTab, setActiveTab] = useState<TabKey>("featured");

  const items = useMemo(() => {
    const active = products.filter((p) => p.isActive);
    if (activeTab === "featured") {
      const f = active.filter((p) => p.isFeatured);
      return (f.length >= 4 ? f : active).slice(0, 8);
    }
    if (activeTab === "bestsellers") {
      const b = active.filter((p) => p.isBestSeller);
      return (b.length >= 4 ? b : active).slice(0, 8);
    }
    if (activeTab === "new") {
      const n = active.filter((p) => p.isNewArrival);
      return (n.length >= 4 ? n : active).slice(0, 8);
    }
    return active.filter((p) => p.price <= 999).slice(0, 8);
  }, [activeTab, products]);

  return (
    <section className="cv-auto mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-maroon-600 dark:text-gold-300">
            {lang === "hi" ? "चुनिंदा कलेक्शन" : "Curated Edit"}
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
            {lang === "hi"
              ? "तांडा व पूरे भारत का बेहतरीन कपड़ा संग्रह"
              : "Handpicked From Our Looms & Shelves"}
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["featured", lang === "hi" ? "खास पसंद" : "Featured"],
              ["bestsellers", lang === "hi" ? "सबसे ज़्यादा बिकने वाले" : "Best Sellers"],
              ["new", lang === "hi" ? "नया कलेक्शन" : "New Arrivals"],
              ["value", lang === "hi" ? "₹999 से कम" : "Under ₹999"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                activeTab === key
                  ? "bg-maroon-600 text-white shadow-sm"
                  : "border border-ivory-300 bg-white text-ink-700 hover:bg-ivory-100 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {items.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div className="mt-8 text-center">
        <Link
          href="/shop"
          className="inline-flex h-11 items-center rounded-full border border-maroon-600 px-7 text-sm font-bold text-maroon-700 transition hover:bg-maroon-600 hover:text-white dark:border-gold-400 dark:text-gold-300 dark:hover:bg-gold-500 dark:hover:text-ink-900"
        >
          View All Products →
        </Link>
      </div>
    </section>
  );
}

