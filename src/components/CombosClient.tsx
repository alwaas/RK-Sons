"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Sparkles } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { formatINR } from "@/lib/pricing";
import type { Product } from "@/types/store";

interface ComboBundle {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  couponHint: string;
  items: Product[];
}

export function CombosClient({ products }: { products: Product[] }) {
  const { addToCart, openCartDrawer } = useStore();

  const findProd = (id: string) => products.find((p) => p.id === id);

  const bundles: ComboBundle[] = [
    {
      id: "combo-office",
      badge: "Best Value Men's Pair",
      title: "Executive Office Trouser Cloth + Oxford Shirt Combo",
      subtitle:
        "Pair wrinkle-resistant 1.30m formal trouser cloth with our breathable 100% Oxford cotton shirt.",
      couponHint: "Qualifies for FREE Shipping + WELCOME100 / RKS10",
      items: [findProd("prod-5"), findProd("prod-7")].filter((p): p is Product =>
        Boolean(p)
      ),
    },
    {
      id: "combo-festive",
      badge: "Family Gift & Festive Combo",
      title: "Men's Kurta Pajama + Jaipur Pure Cotton Suit Pack",
      subtitle:
        "Coordinated ethnic pairing for pooja, family functions, and gifting across India.",
      couponHint: "Use RKS10 at checkout for extra 10% OFF",
      items: [findProd("prod-9"), findProd("prod-1")].filter((p): p is Product =>
        Boolean(p)
      ),
    },
    {
      id: "combo-home",
      badge: "Bedroom Comfort Duo",
      title: "King 180 TC Cotton Bedsheet + Mulmul Summer Dohar",
      subtitle:
        "Complete breathable cotton bedroom refresh with 2 matching pillow covers & 3-layer reversible dohar.",
      couponHint: "Use RKS10 at checkout for extra 10% OFF",
      items: [findProd("prod-11"), findProd("prod-13")].filter(
        (p): p is Product => Boolean(p)
      ),
    },
  ].filter((b) => b.items.length === 2);

  const handleAddBundle = (bundle: ComboBundle) => {
    bundle.items.forEach((p, idx) => {
      addToCart(
        {
          productId: p.id,
          slug: p.slug,
          title: p.title,
          sku: `${p.sku}-${p.variants[0]?.skuSuffix || "STD"}`,
          image: p.images[0] || "/images/products/cotton-suit-jaipur.jpg",
          price: p.price,
          mrp: p.mrp,
          fabric: p.fabric,
          size: p.sizes[0] || "Standard",
          color: p.variants[0]?.colorName || "Default",
          quantity: 1,
          department: p.department,
        },
        { openDrawer: idx === bundle.items.length - 1 }
      );
    });
    openCartDrawer();
  };

  return (
    <div className="space-y-6">
      {bundles.map((bundle) => {
        const totalSale = bundle.items.reduce((s, p) => s + p.price, 0);
        const totalMrp = bundle.items.reduce((s, p) => s + p.mrp, 0);
        return (
          <section
            key={bundle.id}
            className="grid gap-6 rounded-3xl border border-ivory-300 bg-white p-5 sm:p-7 shadow-card lg:grid-cols-12 dark:border-ink-700/60 dark:bg-[#201B18]"
          >
            <div className="grid grid-cols-2 gap-3 lg:col-span-6">
              {bundle.items.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.slug}`}
                  className="group overflow-hidden rounded-2xl border border-ivory-200 bg-ivory-50 dark:border-ink-700 dark:bg-[#292320]"
                >
                  <div className="relative aspect-[3/4]">
                    <Image
                      src={item.images[0] || "/images/products/cotton-suit-jaipur.jpg"}
                      alt={item.title}
                      fill
                      sizes="(max-width: 1024px) 45vw, 22vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2.5">
                    <p className="line-clamp-1 text-xs font-bold">{item.title}</p>
                    <p className="text-xs font-semibold text-maroon-700 dark:text-gold-300">
                      {formatINR(item.price)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="flex flex-col justify-center space-y-3 lg:col-span-6">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-maroon-700 dark:bg-maroon-900/50 dark:text-gold-300">
                <Sparkles className="h-3.5 w-3.5" />
                {bundle.badge}
              </span>
              <h2 className="font-serif text-2xl font-bold text-ink-900 sm:text-3xl dark:text-ivory-50">
                {bundle.title}
              </h2>
              <p className="text-sm text-ink-600 dark:text-ink-300">
                {bundle.subtitle}
              </p>

              <div className="flex flex-wrap items-baseline gap-3 pt-1">
                <span className="text-2xl font-extrabold text-maroon-700 dark:text-gold-300">
                  {formatINR(totalSale)}
                </span>
                <span className="text-sm text-ink-500 line-through">
                  {formatINR(totalMrp)}
                </span>
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  Save {formatINR(totalMrp - totalSale)}
                </span>
              </div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {bundle.couponHint}
              </p>

              <button
                type="button"
                onClick={() => handleAddBundle(bundle)}
                className="mt-2 inline-flex h-12 w-full sm:w-fit items-center justify-center gap-2 rounded-xl bg-maroon-600 px-7 text-sm font-bold text-white shadow-md hover:bg-maroon-700"
              >
                <ShoppingBag className="h-4 w-4" />
                Add Complete Combo to Bag
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}

