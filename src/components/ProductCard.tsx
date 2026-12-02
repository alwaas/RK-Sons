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
  const primaryImg =
    product.images[0] || "/images/products/cotton-suit-jaipur.svg";
  const secondaryImg = product.images[1] || primaryImg;
  const [imgSrc, setImgSrc] = useState(primaryImg);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);

  const discount = getDiscountPercent(product.price, product.mrp);
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;
  const activeVariant = product.variants[selectedColorIdx] || product.variants[0];

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (outOfStock) return;
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      sku: `${product.sku}-${activeVariant?.skuSuffix || "STD"}`,
      image: imgSrc,
      price: product.price,
      mrp: product.mrp,
      fabric: product.fabric,
      size: product.sizes[0] || "Standard",
      color: activeVariant?.colorName || "Default",
      quantity: 1,
      department: product.department,
    });
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-ivory-300/80 bg-white shadow-card transition-shadow duration-200 hover:shadow-card-hover dark:border-ink-700/60 dark:bg-[#201B18]">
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
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {secondaryImg !== primaryImg && (
            <Image
              src={secondaryImg}
              alt={`${product.title} alternate view`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              loading="lazy"
              className="hidden object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:block"
            />
          )}
        </Link>

        {/* Minimal Editorial Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col gap-1">
          {discount > 0 && (
            <span className="rounded-md bg-maroon-700/95 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-sm">
              -{discount}%
            </span>
          )}
          {product.isNewArrival && !outOfStock && (
            <span className="rounded-md bg-ivory-50/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-maroon-700 shadow-sm">
              New
            </span>
          )}
          {outOfStock && (
            <span className="rounded-md bg-ink-900/90 px-2 py-0.5 text-[10px] font-bold text-white">
              Sold Out
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-ink-700 shadow-sm transition-transform hover:scale-105 dark:bg-ink-900/90 dark:text-ivory-100"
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
            className="absolute bottom-2.5 left-2.5 right-2.5 hidden h-9 items-center justify-center gap-1.5 rounded-xl bg-maroon-700/95 text-xs font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 sm:flex hover:bg-maroon-800"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Add to Bag
          </button>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-ink-500 dark:text-ink-300">
          <span className="truncate">{product.fabric}</span>
          {product.variants.length > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              {product.variants.slice(0, 4).map((v, idx) => (
                <button
                  key={v.colorName}
                  type="button"
                  title={v.colorName}
                  aria-label={`Select color ${v.colorName}`}
                  onClick={() => {
                    setSelectedColorIdx(idx);
                    if (v.imageUrl) setImgSrc(v.imageUrl);
                  }}
                  className={`h-3 w-3 rounded-full border transition-transform ${
                    idx === selectedColorIdx
                      ? "scale-125 border-maroon-700 ring-1 ring-maroon-600/40"
                      : "border-black/20"
                  }`}
                  style={{ backgroundColor: v.colorHex }}
                />
              ))}
            </div>
          )}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm sm:text-[15px] font-semibold leading-snug text-ink-900 hover:text-maroon-700 dark:text-ivory-100 dark:hover:text-gold-300"
        >
          {lang === "hi" && product.titleHi ? product.titleHi : product.title}
        </Link>

        <div className="mt-auto flex items-baseline justify-between gap-2 pt-2.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-bold text-maroon-700 dark:text-gold-300">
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
            aria-label={`Add ${product.title} to bag`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-ivory-200 text-maroon-700 hover:bg-maroon-600 hover:text-white disabled:opacity-40 sm:hidden dark:bg-ink-700 dark:text-gold-300"
          >
            <ShoppingBag className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
