"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookmarkPlus, MessageCircle, Minus, Plus, ShoppingBag, Tag, Trash2, Truck } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { tUi } from "@/lib/i18n";
import { buildWhatsAppUrl, calculateCartTotals, formatINR } from "@/lib/pricing";

interface PublicCouponHint {
  code: string;
  description: string;
  minOrderAmount: number;
}

export default function CartPage() {
  const {
    cart,
    updateCartQty,
    updateCartItemNote,
    removeFromCart,
    toggleWishlist,
    isWishlisted,
    clearCart,
    appliedCoupon,
    setAppliedCoupon,
    settings,
    lang,
    showToast,
  } = useStore();
  const t = tUi(lang);

  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || "");
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [availableCoupons, setAvailableCoupons] = useState<PublicCouponHint[]>([]);

  useEffect(() => {
    fetch("/api/coupons/validate")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.coupons)) setAvailableCoupons(data.coupons);
      })
      .catch(() => {});
  }, []);

  const totals = calculateCartTotals(cart, settings, { coupon: appliedCoupon });

  const applyCode = async (rawCode: string) => {
    setCouponError("");
    const code = rawCode.trim().toUpperCase();
    if (!code) return;

    setCheckingCoupon(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal: totals.subtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setCouponError(data.reason || "Invalid coupon code");
        setAppliedCoupon(null);
      } else {
        setAppliedCoupon(data.coupon);
        setCouponInput(data.coupon.code);
        showToast(`Coupon ${data.coupon.code} applied!`);
      }
    } catch {
      setCouponError("Unable to validate coupon right now.");
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await applyCode(couponInput);
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-maroon-50 text-maroon-600 dark:bg-maroon-900/40 dark:text-gold-300">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
          Your Cart is Empty
        </h1>
        <p className="mt-2 text-sm text-ink-500 dark:text-ink-300">
          Explore pure cotton suits, men&apos;s shirts, kurta-pajama sets, and bedsheets from R K &amp; Sons.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex h-12 items-center rounded-xl bg-maroon-600 px-6 text-sm font-bold text-white hover:bg-maroon-700"
        >
          Continue Shopping →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
          {t.bagTitle} ({cart.reduce((s, c) => s + c.quantity, 0)})
        </h1>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-ink-500 underline hover:text-red-600 dark:text-ink-300"
        >
          {t.clearBag}
        </button>
      </div>

      {/* Free Shipping Bar */}
      <div className="mt-4 rounded-2xl border border-ivory-300 bg-white p-4 dark:border-ink-700/60 dark:bg-[#201B18]">
        <div className="flex items-center gap-2 text-sm font-medium text-ink-900 dark:text-ivory-100">
          <Truck className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
          {totals.qualifiesFreeShipping ? (
            <span className="text-emerald-700 font-semibold dark:text-emerald-400">
              {t.freeShipUnlocked}
            </span>
          ) : (
            <span>
              {t.freeShipPromptPre} <strong>{formatINR(totals.freeShippingRemaining)}</strong>{" "}
              {t.freeShipPromptPost} (otherwise flat {formatINR(settings.standardShippingFee)}).
            </span>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="space-y-4 lg:col-span-8">
          {cart.map((item) => (
            <div
              key={`${item.productId}-${item.size}-${item.color}-${item.customNote || ""}`}
              className="flex gap-4 rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
            >
              <Link
                href={`/products/${item.slug}`}
                className="relative h-28 w-[88px] shrink-0 overflow-hidden rounded-xl bg-ivory-100"
              >
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-semibold text-ink-900 hover:text-maroon-600 dark:text-ivory-100"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-ink-500 dark:text-ink-300">
                      Color: {item.color} • Cut/Size: {item.size}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={120}
                        value={item.customNote || ""}
                        onChange={(e) =>
                          updateCartItemNote(
                            item.productId,
                            item.size,
                            item.color,
                            item.customNote,
                            e.target.value
                          )
                        }
                        placeholder="Add cut / tailoring note (optional)"
                        aria-label={`Tailoring note for ${item.title}`}
                        className="h-8 sm:h-7 w-full max-w-xs rounded-lg border border-ivory-300 bg-ivory-50 px-2.5 text-base sm:text-[11px] text-ink-800 placeholder:text-ink-400 focus:border-maroon-600 focus:outline-none dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isWishlisted(item.productId)) {
                          toggleWishlist(item.productId);
                        }
                        removeFromCart(
                          item.productId,
                          item.size,
                          item.color,
                          item.customNote || ""
                        );
                        showToast(`Saved "${item.title}" to wishlist`);
                      }}
                      title="Save for Later"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-ivory-300 px-2 text-[11px] font-semibold text-maroon-700 hover:bg-ivory-100 dark:border-ink-700 dark:text-gold-300"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Save Later</span>
                    </button>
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
                      className="rounded-lg p-1.5 text-ink-500 hover:bg-red-50 hover:text-red-600 dark:text-ink-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-xl border border-ivory-300 dark:border-ink-700">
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
                      className="flex h-9 w-9 items-center justify-center"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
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
                      className="flex h-9 w-9 items-center justify-center"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-bold text-maroon-700 dark:text-gold-300">
                      {formatINR(item.price * item.quantity)}
                    </p>
                    {item.mrp > item.price && (
                      <p className="text-xs text-ink-500 line-through">
                        {formatINR(item.mrp * item.quantity)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary & Coupon */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-ivory-300 bg-white p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <h2 className="font-serif text-xl font-bold text-ink-900 dark:text-ivory-100">
              {t.orderSummary}
            </h2>

            {/* Coupon Form */}
            <form onSubmit={handleApplyCoupon} className="mt-4">
              <label className="text-xs font-bold uppercase tracking-wider text-ink-500">
                {t.haveCoupon}
              </label>
              <div className="mt-1.5 flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Try RKS10 or TANDA50"
                    className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 pl-9 pr-3 text-base sm:text-sm uppercase dark:border-ink-700 dark:bg-[#292320]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={checkingCoupon}
                  className="h-10 rounded-xl bg-ink-900 px-4 text-xs font-bold text-white hover:bg-maroon-700 dark:bg-gold-500 dark:text-ink-900"
                >
                  {checkingCoupon ? "..." : "Apply"}
                </button>
              </div>
              {couponError && <p className="mt-1.5 text-xs text-red-600">{couponError}</p>}
              {availableCoupons.length > 0 && !appliedCoupon && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-ink-500">Tap to apply:</span>
                  {availableCoupons.map((cpn) => (
                    <button
                      key={cpn.code}
                      type="button"
                      onClick={() => applyCode(cpn.code)}
                      title={cpn.description}
                      className="rounded-full border border-maroon-200 bg-maroon-50 px-2.5 py-0.5 text-[11px] font-bold text-maroon-700 hover:bg-maroon-600 hover:text-white dark:border-gold-400/30 dark:bg-maroon-900/40 dark:text-gold-300"
                    >
                      {cpn.code} (Min ₹{cpn.minOrderAmount})
                    </button>
                  ))}
                </div>
              )}
              {appliedCoupon && (
                <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                  <span>Applied: {appliedCoupon.code}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput("");
                    }}
                    className="underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>

            <dl className="mt-5 space-y-2.5 border-t border-ivory-200 pt-4 text-sm dark:border-ink-700/60">
              <div className="flex justify-between">
                <dt className="text-ink-700 dark:text-ink-300">Subtotal</dt>
                <dd className="font-semibold">{formatINR(totals.subtotal)}</dd>
              </div>
              {totals.productSavings > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>MRP Savings</dt>
                  <dd>-{formatINR(totals.productSavings)}</dd>
                </div>
              )}
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>Coupon ({appliedCoupon?.code})</dt>
                  <dd>-{formatINR(totals.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-700 dark:text-ink-300">Pan-India Shipping</dt>
                <dd className="font-semibold">
                  {totals.shippingFee === 0 ? (
                    <span className="text-emerald-700 dark:text-emerald-400">FREE</span>
                  ) : (
                    formatINR(totals.shippingFee)
                  )}
                </dd>
              </div>
              <div className="flex justify-between border-t border-ivory-200 pt-3 text-base font-extrabold dark:border-ink-700/60">
                <dt>Estimated Total</dt>
                <dd className="text-maroon-700 dark:text-gold-300">{formatINR(totals.total)}</dd>
              </div>
            </dl>

            <Link
              href="/checkout"
              className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-maroon-600 text-sm font-bold text-white shadow-md hover:bg-maroon-700"
            >
              {t.proceedCheckout}
            </Link>

            <a
              href={buildWhatsAppUrl(
                settings.whatsappPrimary,
                [
                  "Namaste R K & Sons! Please help me place this cart order:",
                  ...cart.map(
                    (i, idx) =>
                      `${idx + 1}. ${i.title} (${i.color}, ${i.size}${i.customNote ? ` • Note: ${i.customNote}` : ""}) x${i.quantity} - ${formatINR(i.price * i.quantity)}`
                  ),
                  `Estimated Total: ${formatINR(totals.total)}`,
                ].join("\n")
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] text-xs font-bold text-white hover:bg-[#166534]"
            >
              <MessageCircle className="h-4 w-4" />
              {t.shareWhatsappBag}
            </a>

            <p className="mt-3 text-center text-xs text-ink-500 dark:text-ink-300">
              Cash on Delivery (COD) available in Tanda (224190) area. Online UPI/Cards across India.
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Checkout Summary Bar */}
      <div className="fixed bottom-[calc(3.6rem+env(safe-area-inset-bottom))] left-0 right-0 z-30 flex items-center justify-between gap-3 border-t border-ivory-300 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur-sm lg:hidden dark:border-ink-700 dark:bg-[#1A1614]/95">
        <div>
          <p className="text-[11px] font-medium text-ink-500 dark:text-ink-300">
            {t.estimatedTotal}
          </p>
          <p className="text-base font-extrabold text-maroon-700 dark:text-gold-300">
            {formatINR(totals.total)}
          </p>
        </div>
        <Link
          href="/checkout"
          className="inline-flex h-10 items-center justify-center rounded-xl bg-maroon-600 px-5 text-xs font-bold text-white shadow-sm hover:bg-maroon-700"
        >
          {t.proceedCheckout}
        </Link>
      </div>
    </div>
  );
}
