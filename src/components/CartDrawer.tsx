"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { calculateCartTotals, formatINR } from "@/lib/pricing";
import type { Department } from "@/types/store";
import { useStore } from "./StoreProvider";

export interface CartUpsellItem {
  id: string;
  title: string;
  slug: string;
  sku: string;
  image: string;
  price: number;
  mrp: number;
  fabric: string;
  department: Department;
  defaultSize: string;
  defaultColor: string;
}

export function CartDrawer({
  upsellProducts = [],
}: {
  upsellProducts?: CartUpsellItem[];
}) {
  const {
    cart,
    cartCount,
    cartDrawerOpen,
    closeCartDrawer,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    appliedCoupon,
    settings,
  } = useStore();

  useEffect(() => {
    if (!cartDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCartDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cartDrawerOpen, closeCartDrawer]);

  if (!cartDrawerOpen) return null;

  const totals = calculateCartTotals(cart, settings, { coupon: appliedCoupon });
  const progress = Math.min(
    100,
    Math.round((totals.subtotal / Math.max(1, settings.freeShippingThreshold)) * 100)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div className="fixed inset-0" onClick={closeCartDrawer} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl dark:bg-[#1A1614]">
        <div className="flex items-center justify-between border-b border-ivory-200 px-5 py-4 dark:border-ink-800">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-maroon-600 dark:text-gold-300" />
            <h2 className="font-serif text-xl font-bold text-ink-900 dark:text-ivory-50">
              Your Bag ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCartDrawer}
            aria-label="Close bag"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-ivory-100 dark:hover:bg-[#292320]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="border-b border-ivory-200 bg-ivory-50 px-5 py-3 dark:border-ink-800 dark:bg-[#201B18]">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-800 dark:text-ivory-100">
            <Truck className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
            {totals.qualifiesFreeShipping ? (
              <span className="text-emerald-700 dark:text-emerald-300">
                Free Pan-India Shipping unlocked!
              </span>
            ) : (
              <span>
                Add <strong>{formatINR(totals.freeShippingRemaining)}</strong> more for Free Delivery
              </span>
            )}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ivory-300 dark:bg-ink-700">
            <div
              className="h-full rounded-full bg-maroon-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-ink-300" />
              <p className="mt-3 font-serif text-lg font-bold">Your bag is empty</p>
              <p className="mt-1 text-xs text-ink-500">
                Explore pure cotton suits, men&apos;s wear &amp; handloom bedsheets.
              </p>
              <Link
                href="/shop"
                onClick={closeCartDrawer}
                className="mt-5 inline-flex h-10 items-center rounded-xl bg-maroon-600 px-5 text-xs font-bold text-white"
              >
                Browse Fabrics
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}-${item.customNote || ""}`}
                  className="flex gap-3 rounded-2xl border border-ivory-200 p-3 dark:border-ink-800"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCartDrawer}
                    className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-ivory-100"
                  >
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeCartDrawer}
                          className="line-clamp-1 text-sm font-semibold text-ink-900 hover:text-maroon-600 dark:text-ivory-100"
                        >
                          {item.title}
                        </Link>
                        <p className="text-[11px] text-ink-500 dark:text-ink-300">
                          {item.color} • {item.size}
                        </p>
                        {item.customNote && (
                          <p className="mt-0.5 text-[11px] font-medium text-maroon-700 dark:text-gold-300">
                            Note: {item.customNote}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(
                            item.productId,
                            item.size,
                            item.color,
                            item.customNote || ""
                          )
                        }
                        aria-label="Remove item"
                        className="p-1 text-ink-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-ivory-300 dark:border-ink-700">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(
                              item.productId,
                              item.size,
                              item.color,
                              item.quantity - 1,
                              item.customNote || ""
                            )
                          }
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(
                              item.productId,
                              item.size,
                              item.color,
                              item.quantity + 1,
                              item.customNote || ""
                            )
                          }
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="text-sm font-extrabold text-maroon-700 dark:text-gold-300">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {cart.length > 0 &&
            !totals.qualifiesFreeShipping &&
            upsellProducts.filter((u) => !cart.some((c) => c.productId === u.id))
              .length > 0 && (
              <div className="mt-5 rounded-2xl border border-gold-300/70 bg-ivory-50 p-3.5 dark:border-gold-500/30 dark:bg-[#201B18]">
                <p className="text-xs font-bold text-maroon-700 dark:text-gold-300">
                  Add an everyday textile to unlock Free Shipping
                </p>
                <div className="mt-2.5 space-y-2">
                  {upsellProducts
                    .filter((u) => !cart.some((c) => c.productId === u.id))
                    .slice(0, 2)
                    .map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-ivory-200 bg-white p-2 dark:border-ink-700 dark:bg-[#292320]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-ivory-100">
                            <Image
                              src={u.image}
                              alt={u.title}
                              fill
                              className="object-cover"
                              sizes="40px"
                            />
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/product/${u.slug}`}
                              onClick={closeCartDrawer}
                              className="line-clamp-1 text-xs font-semibold text-ink-900 hover:text-maroon-600 dark:text-ivory-100"
                            >
                              {u.title}
                            </Link>
                            <p className="text-[11px] font-bold text-maroon-700 dark:text-gold-300">
                              {formatINR(u.price)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            addToCart(
                              {
                                productId: u.id,
                                slug: u.slug,
                                title: u.title,
                                sku: u.sku,
                                image: u.image,
                                price: u.price,
                                mrp: u.mrp,
                                fabric: u.fabric,
                                department: u.department,
                                size: u.defaultSize,
                                color: u.defaultColor,
                                quantity: 1,
                              },
                              { openDrawer: false }
                            )
                          }
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-maroon-600 px-2.5 text-[11px] font-bold text-white hover:bg-maroon-700"
                        >
                          <Plus className="h-3 w-3" /> Add
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="border-t border-ivory-200 bg-ivory-50 p-5 space-y-3 dark:border-ink-800 dark:bg-[#201B18]">
            <div className="flex justify-between text-sm">
              <span className="text-ink-600 dark:text-ink-300">Subtotal</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-[11px] font-semibold text-ink-500 underline hover:text-red-600"
                >
                  Clear Bag
                </button>
                <span className="font-bold text-ink-900 dark:text-ivory-50">
                  {formatINR(totals.subtotal)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeCartDrawer}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-ivory-300 bg-white text-xs font-bold text-ink-900 hover:bg-ivory-100 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
              >
                View Full Bag
              </Link>
              <Link
                href="/checkout"
                onClick={closeCartDrawer}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-maroon-600 text-xs font-bold text-white hover:bg-maroon-700"
              >
                Checkout <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

