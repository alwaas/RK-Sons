"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  Heart,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import { SIZE_CHARTS } from "@/lib/constants";
import { trackStoreEvent } from "@/lib/analytics";
import {
  buildWhatsAppUrl,
  formatINR,
  getBaseWholesaleRatePerMeter,
  getDiscountPercent,
  getWholesaleTier,
  isCodAvailableForPincode,
  WHOLESALE_MIN_METERS,
} from "@/lib/pricing";
import type { Product, ProductQuestion, ProductReview } from "@/types/store";
import { ProductCard } from "./ProductCard";
import { ProductQASection } from "./ProductQASection";
import { ProductReviewsSection } from "./ProductReviewsSection";
import { useStore } from "./StoreProvider";

export function ProductDetailClient({
  product,
  relatedProducts,
  allProducts,
  pairWithProduct,
  initialReviews = [],
  initialQuestions = [],
}: {
  product: Product;
  relatedProducts: Product[];
  allProducts: Product[];
  pairWithProduct?: Product | null;
  initialReviews?: ProductReview[];
  initialQuestions?: ProductQuestion[];
}) {
  const router = useRouter();
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    recentlyViewed,
    recordViewed,
    settings,
    lang,
    showToast,
  } = useStore();

  const [selectedImage, setSelectedImage] = useState(
    product.images[0] || "/images/products/cotton-suit-jaipur.svg"
  );
  const [selectedColor, setSelectedColor] = useState(
    product.variants[0]?.colorName || "Default"
  );
  const [selectedSize, setSelectedSize] = useState(
    product.sizes[0] || "Standard"
  );
  const [quantity, setQuantity] = useState(1);
  const [customNote, setCustomNote] = useState("");
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [pinInput, setPinInput] = useState("224190");
  const [notifyContact, setNotifyContact] = useState("");
  const [notifySaving, setNotifySaving] = useState(false);
  const [notifySaved, setNotifySaved] = useState(false);
  const [pinStatus, setPinStatus] = useState<{
    checked: boolean;
    valid: boolean;
    codAvailable: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    recordViewed(product.id);
    trackStoreEvent("view_item", {
      value: product.price,
      items: [{ item_id: product.sku, item_name: product.title, price: product.price, quantity: 1 }],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  useEffect(() => {
    if (!zoomOpen && !sizeChartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setZoomOpen(false);
        setSizeChartOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomOpen, sizeChartOpen]);

  const activeVariant =
    product.variants.find((v) => v.colorName === selectedColor) ||
    product.variants[0];
  const discount = getDiscountPercent(product.price, product.mrp);
  const outOfStock = product.stock <= 0 || (activeVariant && activeVariant.stock <= 0);
  const wishlisted = isWishlisted(product.id);

  const deptWhatsapp =
    product.department === "women"
      ? settings.whatsappWomen
      : settings.whatsappPrimary;

  const sizeChart =
    product.sizeChartType && product.sizeChartType !== "none"
      ? SIZE_CHARTS[product.sizeChartType]
      : null;

  const recentProducts = recentlyViewed
    .filter((id) => id !== product.id)
    .map((id) => allProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  const handleAddToCart = () => {
    if (outOfStock) return;
    trackStoreEvent("add_to_cart", {
      value: product.price * quantity,
      items: [
        {
          item_id: `${product.sku}-${activeVariant?.skuSuffix || "STD"}`,
          item_name: product.title,
          price: product.price,
          quantity,
        },
      ],
    });
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      sku: `${product.sku}-${activeVariant?.skuSuffix || "STD"}`,
      image: selectedImage,
      price: product.price,
      mrp: product.mrp,
      fabric: product.fabric,
      size: selectedSize,
      color: selectedColor,
      quantity,
      department: product.department,
      customNote: customNote.trim() || undefined,
    });
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    addToCart(
      {
        productId: product.id,
        slug: product.slug,
        title: product.title,
        sku: `${product.sku}-${activeVariant?.skuSuffix || "STD"}`,
        image: selectedImage,
        price: product.price,
        mrp: product.mrp,
        fabric: product.fabric,
        size: selectedSize,
        color: selectedColor,
        quantity,
        department: product.department,
        customNote: customNote.trim() || undefined,
      },
      { openDrawer: false }
    );
    router.push("/checkout");
  };

  const checkPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pinInput.trim();
    if (!/^[1-9]\d{5}$/.test(clean)) {
      setPinStatus({
        checked: true,
        valid: false,
        codAvailable: false,
        message: "Please enter a valid 6-digit Indian PIN code.",
      });
      return;
    }
    const cod = isCodAvailableForPincode(clean, settings);
    setPinStatus({
      checked: true,
      valid: true,
      codAvailable: cod,
      message: cod
        ? `Great! Tanda Local Area (${clean}): Delivery in 1–2 days & Cash on Delivery (COD) is available.`
        : `Pan-India Delivery to ${clean}: Estimated ${product.deliveryDaysMin}–${product.deliveryDaysMax} days via Prepaid (UPI/Card/Netbanking). COD is currently available in Tanda area only.`,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-28 sm:px-6 lg:pb-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-5 text-xs text-ink-500 dark:text-ink-300">
        <Link href="/" className="hover:text-maroon-600">Home</Link>
        <span className="mx-2">/</span>
        <Link href={`/${product.categorySlug}`} className="hover:text-maroon-600">
          {product.categoryName}
        </Link>
        <span className="mx-2">/</span>
        <span className="font-semibold text-ink-900 dark:text-ivory-100">
          {product.title}
        </span>
      </nav>

      {/* Main Two-Column Grid */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Image Gallery with Zoom */}
        <div className="min-w-0 space-y-3 lg:col-span-6">
          <div className="relative aspect-[3/4] overflow-hidden rounded-3xl border border-ivory-300 bg-white shadow-card dark:border-ink-700 dark:bg-[#201B18]">
            <Image
              src={selectedImage}
              alt={product.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              onError={() => setSelectedImage("/images/products/cotton-suit-jaipur.jpg")}
              className="object-cover"
            />
            {discount > 0 && (
              <span className="absolute left-4 top-4 rounded-full bg-maroon-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
                {discount}% OFF
              </span>
            )}
            <span className="absolute bottom-4 left-4 rounded-full bg-ink-900/75 px-3 py-1 text-[11px] font-semibold text-ivory-50 backdrop-blur-sm">
              {["Front View", "Back / Folded", "Close-Up Detail", "Fabric Texture"][
                Math.max(0, product.images.indexOf(selectedImage))
              ] || `View ${Math.max(1, product.images.indexOf(selectedImage) + 1)}`}
            </span>
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-4 right-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-white/90 px-3.5 text-xs font-bold text-ink-900 shadow-md backdrop-blur-sm hover:bg-white dark:bg-ink-900/85 dark:text-ivory-100"
            >
              <ZoomIn className="h-4 w-4" /> Zoom
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2.5 pt-1">
              {product.images.map((img, i) => {
                const angleLabel =
                  ["Front", "Back / Fold", "Close-Up", "Texture"][i] || `View ${i + 1}`;
                return (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={`flex flex-col overflow-hidden rounded-xl border-2 text-center transition ${
                      selectedImage === img
                        ? "border-maroon-600 ring-2 ring-maroon-600/20"
                        : "border-ivory-300 opacity-80 hover:opacity-100 dark:border-ink-700"
                    }`}
                  >
                    <div className="relative aspect-[3/4] w-full bg-ivory-100">
                      <Image
                        src={img}
                        alt={`${product.title} — ${angleLabel}`}
                        fill
                        sizes="110px"
                        className="object-cover"
                      />
                    </div>
                    <span className="w-full bg-ivory-50 py-1 text-[10px] font-bold text-ink-700 dark:bg-[#292320] dark:text-ivory-200">
                      {angleLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Details, Variants, PIN Check, Actions */}
        <div className="min-w-0 space-y-5 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-maroon-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-maroon-700 dark:bg-maroon-900/40 dark:text-gold-300">
                {product.fabric}
              </span>
              <div className="flex items-center gap-2.5">
                {initialReviews.length > 0 && (
                  <a
                    href="#reviews"
                    className="rounded-full bg-gold-500/20 px-2.5 py-0.5 text-xs font-bold text-maroon-700 hover:underline dark:text-gold-300"
                  >
                    ★{" "}
                    {(
                      initialReviews.reduce((s, r) => s + r.rating, 0) /
                      initialReviews.length
                    ).toFixed(1)}{" "}
                    ({initialReviews.length} verified)
                  </a>
                )}
                <span className="text-xs font-mono text-ink-500 dark:text-ink-300">
                  SKU: {product.sku}-{activeVariant?.skuSuffix || "STD"}
                </span>
              </div>
            </div>

            <h1 className="mt-2 font-serif text-2xl font-bold leading-snug text-ink-900 sm:text-3xl dark:text-ivory-50">
              {product.title}
            </h1>
            {product.titleHi && (
              <p className="mt-0.5 text-sm font-medium text-ink-500 dark:text-ink-300">
                {product.titleHi}
              </p>
            )}
          </div>

          {/* Price & Stock */}
          <div className="rounded-2xl border border-ivory-300 bg-white p-4 dark:border-ink-700/60 dark:bg-[#201B18]">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-maroon-700 dark:text-gold-300">
                {formatINR(product.price)}
              </span>
              {product.mrp > product.price && (
                <span className="text-base text-ink-500 line-through dark:text-ink-300">
                  {formatINR(product.mrp)}
                </span>
              )}
              {discount > 0 && (
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                  Save {formatINR(product.mrp - product.price)} ({discount}% OFF)
                </span>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-ink-500 dark:text-ink-300">
                Inclusive of all taxes • Free delivery on ₹{settings.freeShippingThreshold}+
              </span>
              <span
                className={`font-bold ${
                  outOfStock
                    ? "text-red-600"
                    : "text-emerald-700 dark:text-emerald-400"
                }`}
              >
                {outOfStock
                  ? "Out of Stock"
                  : `In Stock (${activeVariant?.stock ?? product.stock} ready)`}
              </span>
            </div>
          </div>

          {/* Color Variant Selector */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ink-700 dark:text-ivory-200">
              Color: <span className="text-maroon-600 dark:text-gold-300">{selectedColor}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {product.variants.map((variant) => (
                <button
                  key={variant.colorName}
                  type="button"
                  onClick={() => setSelectedColor(variant.colorName)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    selectedColor === variant.colorName
                      ? "border-maroon-600 bg-maroon-50 text-maroon-700 ring-1 ring-maroon-600 dark:bg-maroon-900/40 dark:text-gold-300"
                      : "border-ivory-300 bg-white text-ink-700 hover:border-maroon-500 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-200"
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: variant.colorHex }}
                  />
                  {variant.colorName}
                </button>
              ))}
            </div>
          </div>

          {/* Size / Cut Selector + Size Chart */}
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-700 dark:text-ivory-200">
                Size / Fabric Cut
              </p>
              {sizeChart && (
                <button
                  type="button"
                  onClick={() => setSizeChartOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-maroon-600 hover:underline dark:text-gold-300"
                >
                  <Ruler className="h-3.5 w-3.5" /> Size &amp; Cut Chart
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-h-[42px] rounded-xl border px-4 py-2 text-xs font-bold transition ${
                    selectedSize === size
                      ? "border-maroon-600 bg-maroon-600 text-white"
                      : "border-ivory-300 bg-white text-ink-900 hover:border-maroon-600 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-100"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Custom Cut / Tailoring Note */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-ink-700 dark:text-ivory-200">
              Custom Cut / Gift Note (Optional)
            </label>
            <input
              type="text"
              maxLength={120}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="e.g. Include matching cotton lining / extra 0.25m cut / gift wrap"
              className="mt-1.5 h-10 w-full rounded-xl border border-ivory-300 bg-white px-3.5 text-xs text-ink-900 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-100"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {["2.50m Top Cut", "Include Cotton Lining", "Gift Wrap"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCustomNote(preset)}
                  className="rounded-full border border-ivory-300 bg-ivory-50 px-2.5 py-0.5 text-[11px] font-medium text-ink-700 hover:border-maroon-500 hover:text-maroon-700 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-200"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Wholesale / Bulk Metre Preview (8–50 Mtr MOQ) */}
          {(() => {
            const moq = Math.max(
              WHOLESALE_MIN_METERS,
              product.wholesaleMoqMeters || WHOLESALE_MIN_METERS
            );
            const baseRate = getBaseWholesaleRatePerMeter(product);
            const starterTier = getWholesaleTier(moq, baseRate, moq);
            const topTier = getWholesaleTier(35, baseRate, moq);
            return (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-300/60 bg-ivory-50 p-3.5 text-xs dark:border-gold-400/30 dark:bg-[#292320]">
                <div>
                  <p className="font-bold text-maroon-700 dark:text-gold-300">
                    Wholesale / Bulk Cut ({moq} – 50 Mtr MOQ)
                  </p>
                  <p className="mt-0.5 text-ink-600 dark:text-ink-300">
                    {moq}–19 Mtr: <strong>{formatINR(starterTier.unitRatePerMeter)}/m</strong> • 35–50 Mtr:{" "}
                    <strong>{formatINR(topTier.unitRatePerMeter)}/m</strong>
                  </p>
                </div>
                <Link
                  href={`/wholesale?product=${encodeURIComponent(product.slug)}`}
                  className="inline-flex h-8 items-center rounded-lg bg-maroon-600 px-3 text-[11px] font-bold text-white hover:bg-maroon-700"
                >
                  Request Bulk Quote →
                </Link>
              </div>
            );
          })()}

          {/* Quantity + Desktop Action Buttons */}
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-700 dark:text-ivory-200">
                Quantity
              </span>
              <div className="inline-flex items-center rounded-xl border border-ivory-300 bg-white dark:border-ink-700 dark:bg-[#201B18]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-10 w-10 items-center justify-center text-ink-700 hover:bg-ivory-100 dark:text-ivory-100"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-10 w-10 items-center justify-center text-ink-700 hover:bg-ivory-100 dark:text-ivory-100"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="hidden gap-3 sm:flex">
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAddToCart}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-maroon-600 bg-white px-5 text-sm font-bold text-maroon-700 transition hover:bg-maroon-50 disabled:opacity-40 dark:bg-[#201B18] dark:text-gold-300"
              >
                <ShoppingBag className="h-4 w-4" />
                {lang === "hi" ? "बैग में जोड़ें" : "Add to Cart"}
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleBuyNow}
                className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-maroon-600 px-5 text-sm font-bold text-white shadow-md transition hover:bg-maroon-700 disabled:opacity-40"
              >
                {lang === "hi" ? "अभी खरीदें" : "Buy Now"}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-ivory-300 bg-white text-ink-700 hover:border-maroon-600 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-100"
              >
                <Heart className={`h-5 w-5 ${wishlisted ? "fill-maroon-600 text-maroon-600" : ""}`} />
              </button>
            </div>

            <a
              href={buildWhatsAppUrl(
                deptWhatsapp,
                `Namaste R K & Sons! I am interested in:\n*${product.title}*\nSKU: ${product.sku}\nColor: ${selectedColor}\nSize/Cut: ${selectedSize}\nPrice: ${formatINR(product.price)}\nPlease confirm availability.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 text-sm font-bold text-white hover:bg-[#166534]"
            >
              <MessageCircle className="h-4 w-4" />
              Inquire on WhatsApp ({product.department === "women" ? "Women's Dept: 7860711856" : "Men's/Support: 8887545425"})
            </a>

            {outOfStock && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!notifyContact.trim()) return;
                  setNotifySaving(true);
                  const toastId = showToast("Saving restock alert...", "pending");
                  try {
                    const res = await fetch("/api/products/notify", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        productId: product.id,
                        color: selectedColor,
                        contact: notifyContact.trim(),
                      }),
                    });
                    const json = await res.json().catch(() => ({}));
                    if (res.ok) {
                      setNotifySaved(true);
                      setNotifyContact("");
                      showToast("Restock alert saved! We will notify you first.", "success", {
                        id: toastId,
                      });
                    } else {
                      showToast(json.error || "Enter valid mobile/email", "error", {
                        id: toastId,
                      });
                    }
                  } catch {
                    showToast("Network error saving alert", "error", { id: toastId });
                  } finally {
                    setNotifySaving(false);
                  }
                }}
                className="rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 space-y-2 dark:border-amber-800 dark:bg-amber-950/30"
              >
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                  <Bell className="h-3.5 w-3.5" />
                  {notifySaved
                    ? `You're on the restock list for "${selectedColor}"!`
                    : `Notify me when "${selectedColor}" returns in stock:`}
                </p>
                {!notifySaved && (
                  <div className="flex gap-2">
                    <input
                      required
                      value={notifyContact}
                      onChange={(e) => setNotifyContact(e.target.value)}
                      placeholder="10-digit WhatsApp or Email"
                      className="h-10 flex-1 rounded-xl border border-amber-300 bg-white px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#201B18]"
                    />
                    <button
                      type="submit"
                      disabled={notifySaving}
                      className="h-10 shrink-0 rounded-xl bg-maroon-600 px-3.5 text-xs font-bold text-white hover:bg-maroon-700 disabled:opacity-60"
                    >
                      {notifySaving ? "Saving..." : "Notify Me"}
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Delivery & Tanda COD PIN Checker */}
          <div className="rounded-2xl border border-ivory-300 bg-white p-4 dark:border-ink-700/60 dark:bg-[#201B18]">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-900 dark:text-ivory-100">
              <MapPin className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
              Check Delivery &amp; Tanda COD Availability
            </p>
            <form onSubmit={checkPincode} className="mt-2.5 flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit PIN (e.g. 224190)"
                aria-label="Check delivery PIN code"
                className="h-10 flex-1 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm text-ink-900 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
              />
              <button
                type="submit"
                className="h-10 rounded-xl bg-ink-900 px-4 text-xs font-bold text-white hover:bg-maroon-700 dark:bg-gold-500 dark:text-ink-900"
              >
                Check
              </button>
            </form>
            {pinStatus && (
              <p
                className={`mt-2 text-xs font-medium ${
                  !pinStatus.valid
                    ? "text-red-600"
                    : pinStatus.codAvailable
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-ink-700 dark:text-ivory-200"
                }`}
              >
                {pinStatus.message}
              </p>
            )}
          </div>

          {/* Product Details, Fabric, Care, Return Summary */}
          <div className="space-y-3 rounded-2xl border border-ivory-300 bg-white p-5 text-sm dark:border-ink-700/60 dark:bg-[#201B18]">
            <div>
              <h2 className="font-bold text-ink-900 dark:text-ivory-100">Product Details</h2>
              <p className="mt-1 leading-relaxed text-ink-700 dark:text-ink-300">
                {product.description}
              </p>
            </div>
            <div className="border-t border-ivory-200 pt-3 dark:border-ink-700/50">
              <h3 className="font-bold text-ink-900 dark:text-ivory-100">Fabric &amp; Measurements</h3>
              <p className="mt-0.5 text-ink-700 dark:text-ink-300">{product.fabricDetails}</p>
            </div>
            <div className="border-t border-ivory-200 pt-3 dark:border-ink-700/50">
              <h3 className="font-bold text-ink-900 dark:text-ivory-100">Care Instructions</h3>
              <p className="mt-0.5 text-ink-700 dark:text-ink-300">{product.careInstructions}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-ivory-200 pt-3 text-xs text-ink-700 dark:border-ink-700/50 dark:text-ink-300">
              <span className="inline-flex items-center gap-1">
                <Truck className="h-4 w-4 text-maroon-600" /> {product.deliveryDaysMin}-{product.deliveryDaysMax}d Delivery
              </span>
              <span className="inline-flex items-center gap-1">
                <RefreshCw className="h-4 w-4 text-maroon-600" /> 7-Day Return
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-maroon-600" /> Verified Cut
              </span>
            </div>
          </div>

          {/* Complete the Look / Pair With */}
          {pairWithProduct && (
            <div className="rounded-2xl border border-gold-500/40 bg-ivory-50 p-4 dark:border-gold-500/30 dark:bg-[#292320]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
                Complete the Look / Pair With
              </p>
              <div className="mt-2.5 flex items-center justify-between gap-3">
                <Link
                  href={`/products/${pairWithProduct.slug}`}
                  className="flex items-center gap-3 min-w-0"
                >
                  <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-white">
                    <Image
                      src={pairWithProduct.images[0] || "/images/products/cotton-suit-jaipur.jpg"}
                      alt={pairWithProduct.title}
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-ink-900 dark:text-ivory-100">
                      {pairWithProduct.title}
                    </p>
                    <p className="text-xs font-semibold text-maroon-700 dark:text-gold-300">
                      {formatINR(pairWithProduct.price)}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  disabled={outOfStock || pairWithProduct.stock <= 0}
                  onClick={() => {
                    addToCart(
                      {
                        productId: product.id,
                        slug: product.slug,
                        title: product.title,
                        sku: `${product.sku}-${activeVariant?.skuSuffix || "STD"}`,
                        image: selectedImage,
                        price: product.price,
                        mrp: product.mrp,
                        fabric: product.fabric,
                        size: selectedSize,
                        color: selectedColor,
                        quantity: 1,
                        department: product.department,
                        customNote: customNote.trim() || undefined,
                      },
                      { openDrawer: false }
                    );
                    addToCart({
                      productId: pairWithProduct.id,
                      slug: pairWithProduct.slug,
                      title: pairWithProduct.title,
                      sku: `${pairWithProduct.sku}-${pairWithProduct.variants[0]?.skuSuffix || "STD"}`,
                      image:
                        pairWithProduct.images[0] ||
                        "/images/products/cotton-suit-jaipur.jpg",
                      price: pairWithProduct.price,
                      mrp: pairWithProduct.mrp,
                      fabric: pairWithProduct.fabric,
                      size: pairWithProduct.sizes[0] || "Standard",
                      color: pairWithProduct.variants[0]?.colorName || "Default",
                      quantity: 1,
                      department: pairWithProduct.department,
                    });
                  }}
                  className="shrink-0 rounded-xl bg-maroon-600 px-3 py-2 text-xs font-bold text-white hover:bg-maroon-700 disabled:opacity-40"
                >
                  + Add Both
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Verified Customer Reviews */}
      <div id="reviews">
        <ProductReviewsSection
          productId={product.id}
          initialReviews={initialReviews}
        />
      </div>

      {/* Fabric & Cut Q&A */}
      <div id="questions">
        <ProductQASection
          productId={product.id}
          initialQuestions={initialQuestions}
        />
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-14">
          <h2 className="font-serif text-2xl font-bold text-ink-900 dark:text-ivory-50">
            Related Products
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-2xl font-bold text-ink-900 dark:text-ivory-50">
            Recently Viewed
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex items-center gap-2 border-t border-ivory-300 bg-ivory-50/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden dark:border-ink-700 dark:bg-[#1A1614]/95">
        <a
          href={buildWhatsAppUrl(
            deptWhatsapp,
            `Namaste R K & Sons! Inquiry for ${product.title} (${formatINR(product.price)})`
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Inquiry"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white"
        >
          <MessageCircle className="h-5 w-5" />
        </a>
        <button
          type="button"
          disabled={outOfStock}
          onClick={handleAddToCart}
          className="h-11 flex-1 rounded-xl border-2 border-maroon-600 bg-white text-xs font-bold text-maroon-700 disabled:opacity-40 dark:bg-[#241F1C] dark:text-gold-300"
        >
          Add to Cart
        </button>
        <button
          type="button"
          disabled={outOfStock}
          onClick={handleBuyNow}
          className="h-11 flex-1 rounded-xl bg-maroon-600 text-xs font-bold text-white disabled:opacity-40"
        >
          {outOfStock ? "Out of Stock" : "Buy Now"}
        </button>
      </div>

      {/* Image Zoom Modal */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product view"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink-900"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="relative h-[80vh] w-full max-w-xl overflow-hidden rounded-2xl bg-ivory-50">
            <Image
              src={selectedImage}
              alt={product.title}
              fill
              className="object-contain"
            />
          </div>
        </div>
      )}

      {/* Size Chart Modal */}
      {sizeChartOpen && sizeChart && (
        <div
          onClick={() => setSizeChartOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={sizeChart.title}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-5 sm:p-6 shadow-2xl dark:bg-[#201B18]"
          >
            <div className="flex items-center justify-between border-b border-ivory-200 pb-3 dark:border-ink-700">
              <h3 className="font-serif text-xl font-bold text-ink-900 dark:text-ivory-100">
                {sizeChart.title}
              </h3>
              <button
                type="button"
                onClick={() => setSizeChartOpen(false)}
                aria-label="Close size chart"
                className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-ivory-100 dark:hover:bg-ink-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-ivory-300 text-maroon-700 dark:border-ink-700 dark:text-gold-300">
                    {sizeChart.columns.map((col) => (
                      <th key={col} className="py-2 pr-3 font-bold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sizeChart.rows.map((row, idx) => (
                    <tr
                      key={idx}
                      className="border-b border-ivory-200 last:border-0 dark:border-ink-700/50"
                    >
                      {row.map((cell, ci) => (
                        <td key={ci} className="py-2.5 pr-3 text-ink-700 dark:text-ivory-200">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-ink-500 dark:text-ink-300">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Need help picking a cut or size? WhatsApp us before ordering!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
