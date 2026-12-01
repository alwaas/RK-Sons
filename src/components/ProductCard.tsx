"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { formatINR, getDiscountPercent } from "@/lib/pricing";
import type { Product } from "@/types/store";
import { useStore } from "./StoreProvider";

export function ProductCard({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const { addToCart, toggleWishlist, isWishlisted, lang } = useStore();
  const [imgSrc, setImgSrc] = useState(
    product.images[0] || "/images/products/cotton-suit-jaipur.svg"
  );
  const discount = getDiscountPercent(product.price, product.mrp);
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (outOfStock) return;
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      sku: `${product.sku}-${product.variants[0]?.skuSuffix || "STD"}`,
      image: imgSrc,
      price: product.price,
      mrp: product.mrp,
      fabric: product.fabric,
      size: product.sizes[0] || "Standard",
      color: product.variants[0]?.colorName || "Default",
      quantity: 1,
      department: product.department,
    });
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-ivory-300/90 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover dark:border-ink-700/60 dark:bg-[#201B18]">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-ivory-100 dark:bg-[#292320]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <Image
            src={imgSrc}
            alt={`${product.title} — ${product.fabric}`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            onError={() => setImgSrc("/images/products/cotton-suit-jaipur.svg")}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col gap-1">
          {discount > 0 && (
            <span className="rounded-full bg-maroon-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
              {discount}% OFF
            </span>
          )}
          {product.isNewArrival && !outOfStock && (
            <span className="rounded-full bg-gold-500 px-2.5 py-0.5 text-[11px] font-bold text-ink-900 shadow-sm">
              NEW
            </span>
          )}
          {outOfStock && (
            <span className="rounded-full bg-ink-900/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
              Out of Stock
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-700 shadow-sm backdrop-blur-xs transition hover:scale-105 dark:bg-ink-900/80 dark:text-ivory-100"
        >
          <Heart
            className={`h-4 w-4 ${
              wishlisted ? "fill-maroon-600 text-maroon-600" : ""
            }`}
          />
        </button>

        {/* Quick Add on Hover / Desktop */}
        {!outOfStock && (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="absolute bottom-2.5 left-2.5 right-2.5 hidden h-10 items-center justify-center gap-1.5 rounded-xl bg-maroon-600/95 text-xs font-bold text-white opacity-0 shadow-md backdrop-blur-xs transition group-hover:opacity-100 sm:flex hover:bg-maroon-700"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Quick Add to Cart
          </button>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wide text-maroon-600 dark:text-gold-300">
          <span className="truncate">{product.fabric}</span>
          <span
            className={`shrink-0 ${
              outOfStock
                ? "text-red-600 dark:text-red-400"
                : "text-emerald-700 dark:text-emerald-400"
            }`}
          >
            {outOfStock ? "Sold Out" : "In Stock"}
          </span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 text-sm sm:text-[15px] font-semibold leading-snug text-ink-900 hover:text-maroon-700 dark:text-ivory-100 dark:hover:text-gold-300"
        >
          {lang === "hi" && product.titleHi ? product.titleHi : product.title}
        </Link>

        <p className="mt-1 text-xs text-ink-500 dark:text-ink-300 truncate">
          {product.sizes.slice(0, 3).join(" • ")}
          {product.sizes.length > 3 ? " +" : ""}
        </p>

        <div className="mt-auto flex items-baseline justify-between gap-2 pt-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base sm:text-lg font-bold text-maroon-700 dark:text-gold-300">
              {formatINR(product.price)}
            </span>
            {product.mrp > product.price && (
              <span className="text-xs text-ink-500 line-through dark:text-ink-300">
                {formatINR(product.mrp)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleQuickAdd}
            aria-label={`Add ${product.title} to cart`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-ivory-200 text-maroon-700 hover:bg-maroon-600 hover:text-white disabled:opacity-40 sm:hidden dark:bg-ink-700 dark:text-gold-300"
          >
            <ShoppingBag className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

