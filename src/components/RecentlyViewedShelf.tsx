"use client";

import React from "react";
import Link from "next/link";
import type { Product } from "@/types/store";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

export function RecentlyViewedShelf({ products }: { products: Product[] }) {
  const { recentlyViewed, lang } = useStore();

  const items = recentlyViewed
    .map((id) => products.find((p) => p.id === id && p.isActive))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  if (items.length === 0) return null;

  return (
    <section className="cv-auto mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-maroon-600 dark:text-gold-300">
            {lang === "hi" ? "आपकी पसंद" : "Pick Up Where You Left Off"}
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
            {lang === "hi" ? "हाल ही में देखे गए उत्पाद" : "Recently Viewed Fabrics"}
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
        {items.map((product) => (
          <ProductCard key={`rv-${product.id}`} product={product} />
        ))}
      </div>
    </section>
  );
}

