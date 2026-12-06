"use client";

import React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import type { Product } from "@/types/store";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

export function WishlistClient({ products }: { products: Product[] }) {
  const { wishlist, recentlyViewed, lang } = useStore();
  const savedProducts = products.filter(
    (p) => p.isActive && wishlist.includes(p.id)
  );
  const bestSellers = products
    .filter((p) => p.isActive && p.isBestSeller)
    .slice(0, 4);
  const recentProducts = recentlyViewed
    .map((id) => products.find((p) => p.id === id && p.isActive))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);
  const recommended = recentProducts.length > 0 ? recentProducts : bestSellers;

  if (savedProducts.length === 0) {
    return (
      <div className="space-y-10">
        <div className="rounded-3xl border border-ivory-300 bg-white p-12 text-center shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
          <Heart className="mx-auto h-10 w-10 text-maroon-600 dark:text-gold-300" />
          <h2 className="mt-3 font-serif text-2xl font-bold">
            {lang === "hi" ? "आपकी विशलिस्ट खाली है" : "Your Wishlist is Empty"}
          </h2>
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-300">
            {lang === "hi"
              ? "अपनी पसंद के सूट, शर्ट, कुर्ता या बेडशीट सेव करने के लिए दिल (♥) आइकन पर क्लिक करें।"
              : "Tap the heart icon on any cotton suit, shirt, kurta, or bedsheet to save it here."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/shop"
              className="inline-flex h-11 items-center rounded-xl bg-maroon-600 px-6 text-sm font-bold text-white hover:bg-maroon-700"
            >
              {lang === "hi" ? "कपड़े देखें" : "Explore Fabrics"}
            </Link>
            <Link
              href="/combos"
              className="inline-flex h-11 items-center rounded-xl border border-ivory-400 px-6 text-sm font-bold text-ink-800 hover:bg-ivory-100 dark:border-ink-600 dark:text-ivory-100 dark:hover:bg-ink-800"
            >
              {lang === "hi" ? "वैल्यू कॉम्बो देखें" : "Value Combos"}
            </Link>
          </div>
        </div>

        {recommended.length > 0 ? (
          <section className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
                  {recentProducts.length > 0 ? "Picked From Your History" : "Customer Favorites"}
                </p>
                <h3 className="mt-1 font-serif text-2xl font-bold">
                  {recentProducts.length > 0
                    ? lang === "hi"
                      ? "हाल ही में देखे गए उत्पाद"
                      : "Recently Viewed Fabrics"
                    : lang === "hi"
                      ? "सबसे ज़्यादा पसंद किए जाने वाले"
                      : "Popular Bestsellers"}
                </h3>
              </div>
              <Link
                href="/shop"
                className="text-sm font-semibold text-maroon-600 hover:underline dark:text-gold-300"
              >
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {recommended.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  const totalMrp = savedProducts.reduce((sum, p) => sum + Math.max(p.mrp, p.price), 0);
  const totalSale = savedProducts.reduce((sum, p) => sum + p.price, 0);
  const totalSavings = Math.max(0, totalMrp - totalSale);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-white p-4 text-sm text-ink-700 shadow-card dark:border-ink-700/60 dark:bg-[#201B18] dark:text-ink-200">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            <strong>{savedProducts.length}</strong>{" "}
            {savedProducts.length === 1 ? "item" : "items"} saved
          </span>
          {totalSavings > 0 && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              You save ₹{totalSavings.toLocaleString("en-IN")} vs MRP today
            </span>
          )}
        </div>
        <Link
          href="/wholesale"
          className="font-semibold text-maroon-700 hover:underline dark:text-gold-300"
        >
          Need 8–50 Mtr bulk fabric pricing? →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {savedProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}

