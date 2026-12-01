"use client";

import React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import type { Product } from "@/types/store";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

export function WishlistClient({ products }: { products: Product[] }) {
  const { wishlist } = useStore();
  const savedProducts = products.filter(
    (p) => p.isActive && wishlist.includes(p.id)
  );

  if (savedProducts.length === 0) {
    return (
      <div className="rounded-3xl border border-ivory-300 bg-white p-12 text-center shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
        <Heart className="mx-auto h-10 w-10 text-maroon-600 dark:text-gold-300" />
        <h2 className="mt-3 font-serif text-2xl font-bold">
          Your Wishlist is Empty
        </h2>
        <p className="mt-1 text-sm text-ink-500">
          Tap the heart icon on any cotton suit, shirt, kurta, or bedsheet to save it here.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex h-11 items-center rounded-xl bg-maroon-600 px-6 text-sm font-bold text-white hover:bg-maroon-700"
        >
          Explore Fabrics
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
      {savedProducts.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

