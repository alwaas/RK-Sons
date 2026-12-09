"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  MessageCircle,
  PackageCheck,
  Plus,
  Printer,
  Ruler,
  Search,
  SearchCheck,
  Trash2,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { trackStoreEvent } from "@/lib/analytics";
import { INDIAN_STATES } from "@/lib/constants";
import {
  buildWhatsAppUrl,
  formatINR,
  getBaseWholesaleRatePerMeter,
  getWholesaleTier,
  resolveIndianPincodeMeta,
  WHOLESALE_MAX_SLAB_METERS,
  WHOLESALE_MIN_METERS,
} from "@/lib/pricing";
import type { Product, WholesaleInquiry } from "@/types/store";

interface DraftBulkItem {
  product: Product;
  colorMix: string;
  meters: number;
}

const METER_PRESETS = [8, 12, 20, 35, 50] as const;

export function WholesaleClient({
  products,
  preselectSlug = "",
  initialMode = "builder",
}: {
  products: Product[];
  preselectSlug?: string;
  initialMode?: "builder" | "track";
}) {
  const { settings, showToast } = useStore();

  const [mode, setMode] = useState<"builder" | "track">(initialMode);
  const [deptFilter, setDeptFilter] = useState<"all" | "men" | "women" | "home">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [meterInputs, setMeterInputs] = useState<Record<string, number>>({});
  const [colorMixInputs, setColorMixInputs] = useState<Record<string, string>>({});
  const [bulkItems, setBulkItems] = useState<DraftBulkItem[]>([]);

  // Form fields
  const [businessName, setBusinessName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [gstin, setGstin] = useState("");
  const [pincode, setPincode] = useState("224190");
  const [city, setCity] = useState("Tanda");
  const [state, setState] = useState("Uttar Pradesh");
  const [department, setDepartment] = useState<
    "all" | "men" | "women" | "home" | "wedding"
  >("all");
  const [transportPreference, setTransportPreference] = useState(
    "Transport / Bilty (VRL / TCI)"
  );
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [submittedInquiry, setSubmittedInquiry] = useState<WholesaleInquiry | null>(
    null
  );

  // Track inquiry state
  const [trackRef, setTrackRef] = useState("");
  const [trackPhone, setTrackPhone] = useState("");
  const [trackedInquiry, setTrackedInquiry] = useState<WholesaleInquiry | null>(null);
  const [trackError, setTrackError] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive),
    [products]
  );

  // Prefill business profile & GSTIN for signed-in B2B buyers
  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.user) return;
        const u = json.user;
        setBusinessName((prev) => prev || u.businessName || "");
        setContactName((prev) => prev || u.fullName || "");
        setPhone((prev) => prev || u.phone || "");
        setEmail((prev) => prev || u.email || "");
        setGstin((prev) => prev || u.gstin || "");
        const defAddr =
          (Array.isArray(u.addresses) &&
            (u.addresses.find((a: { isDefault?: boolean }) => a.isDefault) ||
              u.addresses[0])) ||
          null;
        if (defAddr) {
          if (defAddr.pincode) setPincode(defAddr.pincode);
          if (defAddr.city) setCity(defAddr.city);
          if (defAddr.state) setState(defAddr.state);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Auto-add preselected product at 8 Mtr MOQ if arriving from a product page
  useEffect(() => {
    if (!preselectSlug) return;
    const match = activeProducts.find((p) => p.slug === preselectSlug);
    if (!match) return;
    const moq = Math.max(WHOLESALE_MIN_METERS, match.wholesaleMoqMeters || WHOLESALE_MIN_METERS);
    setBulkItems((prev) =>
      prev.some((i) => i.product.id === match.id)
        ? prev
        : [
            ...prev,
            {
              product: match,
              colorMix: match.variants[0]?.colorName || "Assorted Store Mix",
              meters: moq,
            },
          ]
    );
  }, [preselectSlug, activeProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProducts.filter((p) => {
      if (deptFilter !== "all" && p.department !== deptFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.fabric} ${p.sku} ${p.categoryName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeProducts, deptFilter, searchQuery]);

  const getProductMeters = (p: Product) =>
    meterInputs[p.id] ?? Math.max(WHOLESALE_MIN_METERS, p.wholesaleMoqMeters || WHOLESALE_MIN_METERS);

  const setProductMeters = (p: Product, val: number) => {
    const min = Math.max(WHOLESALE_MIN_METERS, p.wholesaleMoqMeters || WHOLESALE_MIN_METERS);
    const clean = Math.min(500, Math.max(min, Math.round(val || min)));
    setMeterInputs((prev) => ({ ...prev, [p.id]: clean }));
  };

  const handleAddToEstimate = (p: Product) => {
    const moq = Math.max(WHOLESALE_MIN_METERS, p.wholesaleMoqMeters || WHOLESALE_MIN_METERS);
    const meters = Math.max(moq, getProductMeters(p));
    const colorMix =
      colorMixInputs[p.id] ||
      (p.variants.length > 1
        ? "Assorted Shades"
        : p.variants[0]?.colorName || "Standard Mill Finish");

    setBulkItems((prev) => {
      const idx = prev.findIndex((i) => i.product.id === p.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { product: p, colorMix, meters };
        return next;
      }
      return [...prev, { product: p, colorMix, meters }];
    });
    showToast(`Added ${meters} Mtr of "${p.title}" to bulk quote`);
  };

  const updateDraftMeters = (productId: string, nextMeters: number, moq = WHOLESALE_MIN_METERS) => {
    const clean = Math.min(500, Math.max(moq, Math.round(nextMeters || moq)));
    setBulkItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, meters: clean } : item
      )
    );
  };

  const removeDraftItem = (productId: string) => {
    setBulkItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const summary = useMemo(() => {
    const enriched = bulkItems.map((item) => {
      const moq = Math.max(
        WHOLESALE_MIN_METERS,
        item.product.wholesaleMoqMeters || WHOLESALE_MIN_METERS
      );
      const baseRate = getBaseWholesaleRatePerMeter(item.product);
      const tier = getWholesaleTier(item.meters, baseRate, moq);
      return { ...item, baseRate, tier };
    });
    const totalMeters = enriched.reduce((sum, item) => sum + item.meters, 0);
    const estimatedTotal = enriched.reduce((sum, item) => sum + item.tier.lineTotal, 0);
    return { enriched, totalMeters, estimatedTotal };
  }, [bulkItems]);

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (bulkItems.length === 0) {
      setFormError("Please add at least one fabric (minimum 8 Metres) from the catalog first.");
      return;
    }

    setSubmitting(true);
    const toastId = showToast("Submitting wholesale quote...", "pending");
    try {
      const res = await fetch("/api/wholesale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          contactName,
          phone,
          email,
          gstin,
          city,
          state,
          pincode,
          department,
          transportPreference,
          notes,
          items: bulkItems.map((i) => ({
            productId: i.product.id,
            colorMix: i.colorMix,
            meters: i.meters,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Unable to submit wholesale inquiry";
        setFormError(msg);
        showToast(msg, "error", { id: toastId });
      } else {
        setSubmittedInquiry(data.inquiry);
        trackStoreEvent("wholesale_quote", {
          value: data.inquiry.estimatedTotal,
          transactionId: data.inquiry.inquiryNumber,
          label: `${data.inquiry.totalMeters}m`,
        });
        showToast(
          `Wholesale Quote ${data.inquiry.inquiryNumber} submitted!`,
          "success",
          { id: toastId }
        );
      }
    } catch {
      const msg = "Network error while submitting wholesale inquiry.";
      setFormError(msg);
      showToast(msg, "error", { id: toastId });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError("");
    setTrackedInquiry(null);
    setTrackingLoading(true);
    try {
      const res = await fetch(
        `/api/wholesale?inquiryNumber=${encodeURIComponent(
          trackRef
        )}&phone=${encodeURIComponent(trackPhone)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setTrackError(data.error || "Quote not found");
      } else {
        setTrackedInquiry(data.inquiry);
      }
    } catch {
      setTrackError("Network error while fetching wholesale status.");
    } finally {
      setTrackingLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      {/* Header Banner */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#2B0A13] via-maroon-800 to-maroon-700 p-6 text-ivory-50 shadow-lg sm:p-10 print:hidden">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-ink-900">
              <Ruler className="h-3.5 w-3.5" /> Wholesale &amp; Thaan Orders (8 – 50 Mtr)
            </span>
            <h1 className="font-serif text-3xl font-bold leading-tight sm:text-4xl">
              R K &amp; Sons Wholesale &amp; Bulk Fabric Desk
            </h1>
            <p className="text-sm text-ivory-200 sm:text-base">
              Direct mill &amp; Tanda handloom rates for cloth retailers, boutiques, tailors &amp; wedding/shadi bulk buyers.{" "}
              <strong className="text-gold-300">
                Minimum order starts at {WHOLESALE_MIN_METERS} Metres per fabric up to {WHOLESALE_MAX_SLAB_METERS}+ Metres slabs.
              </strong>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 text-center text-[11px] sm:text-xs sm:min-w-[360px]">
            <div className="rounded-2xl border border-gold-300/30 bg-white/10 p-2 sm:p-3">
              <p className="font-extrabold text-gold-300">8 – 19 Mtr</p>
              <p className="mt-1 font-bold text-white">15% Off</p>
              <p className="text-[10px] sm:text-[11px] text-ivory-200">Starter Cut</p>
            </div>
            <div className="rounded-2xl border border-gold-300/30 bg-white/10 p-2 sm:p-3">
              <p className="font-extrabold text-gold-300">20 – 34 Mtr</p>
              <p className="mt-1 font-bold text-white">20% Off</p>
              <p className="text-[10px] sm:text-[11px] text-ivory-200">Shop Bulk</p>
            </div>
            <div className="rounded-2xl border border-gold-300 bg-gold-500/20 p-2 sm:p-3">
              <p className="font-extrabold text-gold-300">35 – 50 Mtr+</p>
              <p className="mt-1 font-bold text-white">25% Off</p>
              <p className="text-[10px] sm:text-[11px] text-ivory-200">Mill Thaan</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode("builder")}
            className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
              mode === "builder"
                ? "bg-gold-500 text-ink-900"
                : "border border-white/25 bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <Building2 className="h-4 w-4" /> Build Wholesale Quote (Min 8 Mtr)
          </button>
          <button
            type="button"
            onClick={() => setMode("track")}
            className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
              mode === "track"
                ? "bg-gold-500 text-ink-900"
                : "border border-white/25 bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <SearchCheck className="h-4 w-4" /> Track Submitted Quote (RKS-WS-...)
          </button>
        </div>
      </section>

      {/* Wholesale Trade Rules: MOQ, Slabs, 5% GST Invoice & Transport Charges */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
            1. MOQ &amp; Custom Cuts
          </p>
          <p className="mt-1 text-sm font-bold text-ink-900 dark:text-ivory-100">
            8 Mtr Minimum Per Fabric
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-600 dark:text-ink-300">
            Order from <strong>8 Mtr up to 50+ Mtr</strong> full thaans. Request continuous roll or pre-measured 2.5m/4.5m cuts in notes.
          </p>
        </div>
        <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
            2. Tiered Quantity Slabs
          </p>
          <p className="mt-1 text-sm font-bold text-ink-900 dark:text-ivory-100">
            Save 15% to 25% Automatically
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-600 dark:text-ink-300">
            <strong>8–19 Mtr:</strong> 15% Off • <strong>20–34 Mtr:</strong> 20% Off • <strong>35–50+ Mtr:</strong> 25% Off rate per metre.
          </p>
        </div>
        <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
            3. GST B2B Invoice (5%)
          </p>
          <p className="mt-1 text-sm font-bold text-ink-900 dark:text-ivory-100">
            HSN 5208 / 5407 ITC Ready
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-600 dark:text-ink-300">
            Quoted prices include <strong>5% Textile GST</strong> (2.5%+2.5% CGST/SGST in U.P. or 5% IGST outside). Add GSTIN for tax credit.
          </p>
        </div>
        <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
            4. Transport / Bilty Charges
          </p>
          <p className="mt-1 text-sm font-bold text-ink-900 dark:text-ivory-100">
            Tanda Pickup ₹0 • Bilty at Actuals
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-600 dark:text-ink-300">
            U.P. bilty <strong>₹120–₹220/bale</strong>; Pan-India VRL/TCI <strong>₹250–₹450 est.</strong> or To-Pay. <strong>Free bilty on ₹25,000+</strong> orders.
          </p>
        </div>
      </section>

      {/* TRACK WHOLESALE QUOTE TAB */}
      {mode === "track" && (
        <section className="mx-auto max-w-3xl space-y-5">
          <form
            onSubmit={handleTrackInquiry}
            className="grid gap-3 rounded-3xl border border-ivory-300 bg-white p-5 shadow-card sm:grid-cols-3 dark:border-ink-700/60 dark:bg-[#201B18]"
          >
            <input
              required
              value={trackRef}
              onChange={(e) => setTrackRef(e.target.value.toUpperCase())}
              placeholder="Quote No. (e.g. RKS-WS-2026-2001)"
              className="h-11 rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm uppercase dark:border-ink-700 dark:bg-[#292320]"
            />
            <input
              required
              type="tel"
              maxLength={10}
              value={trackPhone}
              onChange={(e) => setTrackPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="10-digit WhatsApp No."
              className="h-11 rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
            />
            <button
              type="submit"
              disabled={trackingLoading}
              className="h-11 rounded-xl bg-maroon-600 text-sm font-bold text-white hover:bg-maroon-700"
            >
              {trackingLoading ? "Checking..." : "Check Quote Status"}
            </button>
          </form>

          {trackError && (
            <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">
              {trackError}
            </p>
          )}

          {trackedInquiry && (
            <div className="rounded-3xl border border-ivory-300 bg-white p-6 shadow-card space-y-4 dark:border-ink-700/60 dark:bg-[#201B18]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ivory-200 pb-3 dark:border-ink-700">
                <div>
                  <p className="font-mono text-base font-bold text-maroon-700 dark:text-gold-300">
                    {trackedInquiry.inquiryNumber}
                  </p>
                  <p className="text-xs text-ink-500">
                    {trackedInquiry.businessName} • {trackedInquiry.city}, {trackedInquiry.state}
                  </p>
                </div>
                <span className="rounded-full bg-maroon-50 px-3 py-1 text-xs font-bold uppercase text-maroon-700 dark:bg-maroon-900/40 dark:text-gold-300">
                  {trackedInquiry.status}
                </span>
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-xl bg-ivory-50 p-3 dark:bg-[#292320]">
                  <p className="text-xs text-ink-500">Total Quantity</p>
                  <p className="font-bold">{trackedInquiry.totalMeters} Metres</p>
                </div>
                <div className="rounded-xl bg-ivory-50 p-3 dark:bg-[#292320]">
                  <p className="text-xs text-ink-500">Estimated Value</p>
                  <p className="font-bold">{formatINR(trackedInquiry.estimatedTotal)}</p>
                </div>
                <div className="rounded-xl bg-ivory-50 p-3 dark:bg-[#292320]">
                  <p className="text-xs text-ink-500">Final Quoted Total</p>
                  <p className="font-bold text-emerald-700 dark:text-emerald-300">
                    {trackedInquiry.quotedTotal
                      ? formatINR(trackedInquiry.quotedTotal)
                      : "Pending Review"}
                  </p>
                </div>
              </div>

              {trackedInquiry.adminNotes && (
                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>Store Note:</strong> {trackedInquiry.adminNotes}
                </p>
              )}

              <ul className="space-y-1.5 text-sm">
                {trackedInquiry.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between gap-2">
                    <span>
                      {item.title} ({item.colorMix}) — <strong>{item.meters} Mtr</strong> @{" "}
                      {formatINR(item.unitRatePerMeter)}/m
                    </span>
                    <span className="font-bold">{formatINR(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* SUBMITTED CONFIRMATION / PRINTABLE PROFORMA */}
      {mode === "builder" && submittedInquiry && (
        <section className="mx-auto max-w-3xl rounded-3xl border border-ivory-300 bg-white p-6 shadow-card sm:p-8 dark:border-ink-700/60 dark:bg-[#201B18]">
          <div className="flex items-start justify-between gap-4 border-b border-ivory-200 pb-4 dark:border-ink-700">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-9 w-9 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Wholesale Quote Registered
                </p>
                <h2 className="font-serif text-2xl font-bold">
                  Ref: {submittedInquiry.inquiryNumber}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmittedInquiry(null);
                setBulkItems([]);
              }}
              className="text-xs font-bold text-maroon-600 underline print:hidden"
            >
              Start Another Quote
            </button>
          </div>

          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <p>
              <strong>Shop / Buyer:</strong> {submittedInquiry.businessName} (
              {submittedInquiry.contactName})
            </p>
            <p>
              <strong>Phone:</strong> +91 {submittedInquiry.phone}
            </p>
            <p>
              <strong>Delivery:</strong> {submittedInquiry.city}, {submittedInquiry.state} —{" "}
              {submittedInquiry.pincode}
            </p>
            <p>
              <strong>Dispatch Via:</strong> {submittedInquiry.transportPreference}
            </p>
          </div>

          <div className="mt-5 overflow-x-auto rounded-2xl border border-ivory-200 dark:border-ink-700">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-ivory-100 text-ink-700 dark:bg-[#292320] dark:text-ivory-200">
                <tr>
                  <th className="p-3">Fabric</th>
                  <th className="p-3">Shade / Mix</th>
                  <th className="p-3 text-right">Metres</th>
                  <th className="p-3 text-right">Rate/Mtr</th>
                  <th className="p-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200 dark:divide-ink-700">
                {submittedInquiry.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="p-3 font-medium">
                      {item.title}
                      <span className="block text-[11px] text-ink-500">
                        {item.tierLabel}
                      </span>
                    </td>
                    <td className="p-3">{item.colorMix}</td>
                    <td className="p-3 text-right font-bold">{item.meters} Mtr</td>
                    <td className="p-3 text-right">
                      {formatINR(item.unitRatePerMeter)}
                    </td>
                    <td className="p-3 text-right font-bold">
                      {formatINR(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-ivory-50 p-4 dark:bg-[#292320]">
            <span className="text-sm font-semibold">
              Total Length: <strong>{submittedInquiry.totalMeters} Metres</strong>
            </span>
            <span className="text-lg font-extrabold text-maroon-700 dark:text-gold-300">
              Estimated Bulk Total: {formatINR(submittedInquiry.estimatedTotal)}
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-3 print:hidden">
            <a
              href={buildWhatsAppUrl(
                submittedInquiry.department === "women"
                  ? settings.whatsappWomen
                  : settings.whatsappPrimary,
                [
                  `Namaste R K & Sons Wholesale Desk!`,
                  `Quote Ref: ${submittedInquiry.inquiryNumber}`,
                  `Buyer: ${submittedInquiry.businessName} (${submittedInquiry.city}, ${submittedInquiry.pincode})`,
                  ...submittedInquiry.items.map(
                    (i, n) =>
                      `${n + 1}. ${i.title} (${i.colorMix}) — ${i.meters} Mtr @ ₹${i.unitRatePerMeter}/m`
                  ),
                  `Total Metres: ${submittedInquiry.totalMeters} Mtr | Est. Total: ${formatINR(submittedInquiry.estimatedTotal)}`,
                ].join("\n")
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#15803D] px-5 text-sm font-bold text-white hover:bg-[#166534]"
            >
              <MessageCircle className="h-4 w-4" />
              Send Quote on WhatsApp Now
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-ivory-300 bg-white px-5 text-sm font-bold text-ink-900 hover:bg-ivory-100 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
            >
              <Printer className="h-4 w-4 text-maroon-600" />
              Print Proforma
            </button>
          </div>
        </section>
      )}

      {/* WHOLESALE CATALOG + BULK ORDER FORM */}
      {mode === "builder" && !submittedInquiry && (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Fabric Selection (8–50+ Mtr) */}
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-col gap-3 rounded-2xl border border-ivory-300 bg-white p-4 shadow-card sm:flex-row sm:items-center dark:border-ink-700/60 dark:bg-[#201B18]">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cambric cotton, rayon, suiting, bedsheets..."
                  className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 pl-10 pr-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["all", "All"],
                    ["men", "Men"],
                    ["women", "Women"],
                    ["home", "Home"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setDeptFilter(k)}
                    className={`h-10 rounded-xl px-3.5 text-xs font-bold transition ${
                      deptFilter === k
                        ? "bg-maroon-600 text-white"
                        : "bg-ivory-100 text-ink-700 hover:bg-ivory-200 dark:bg-[#292320] dark:text-ivory-200"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredProducts.map((product) => {
                const moq = Math.max(
                  WHOLESALE_MIN_METERS,
                  product.wholesaleMoqMeters || WHOLESALE_MIN_METERS
                );
                const selectedMeters = getProductMeters(product);
                const baseRate = getBaseWholesaleRatePerMeter(product);
                const tier = getWholesaleTier(selectedMeters, baseRate, moq);
                const isAdded = bulkItems.some((i) => i.product.id === product.id);
                const selectedColorMix =
                  colorMixInputs[product.id] ||
                  (product.variants.length > 1
                    ? "Assorted Shades"
                    : product.variants[0]?.colorName || "Standard Finish");

                return (
                  <article
                    key={product.id}
                    className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
                  >
                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                      <Link
                        href={`/products/${product.slug}`}
                        className="relative h-24 w-20 sm:h-28 sm:w-24 shrink-0 overflow-hidden rounded-xl bg-ivory-100"
                      >
                        <Image
                          src={product.images[0] || "/images/products/cotton-suit-jaipur.svg"}
                          alt={product.title}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      </Link>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/products/${product.slug}`}
                              className="font-serif text-lg font-bold text-ink-900 hover:text-maroon-700 dark:text-ivory-50"
                            >
                              {product.title}
                            </Link>
                            <p className="text-xs text-ink-500 dark:text-ink-300">
                              {product.fabric} • SKU: {product.sku} • MOQ:{" "}
                              <strong>{moq} Mtr</strong>
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-base font-extrabold text-maroon-700 dark:text-gold-300">
                              {formatINR(tier.unitRatePerMeter)}/Mtr
                            </p>
                            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                              {tier.tierLabel}
                            </p>
                          </div>
                        </div>

                        {/* Metre Quick Selector (8 Mtr to 50 Mtr) */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[11px] font-bold text-ink-600 dark:text-ink-300">
                            Select Length:
                          </span>
                          {METER_PRESETS.filter((m) => m >= moq).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setProductMeters(product, m)}
                              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                                selectedMeters === m
                                  ? "bg-maroon-600 text-white"
                                  : "border border-ivory-300 bg-ivory-50 text-ink-800 hover:border-maroon-500 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
                              }`}
                            >
                              {m} Mtr
                            </button>
                          ))}
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              min={moq}
                              max={500}
                              value={selectedMeters}
                              onChange={(e) =>
                                setProductMeters(product, Number(e.target.value))
                              }
                              aria-label={`Metres for ${product.title}`}
                              className="h-7 w-16 rounded-lg border border-ivory-300 bg-white px-2 text-center text-xs font-bold dark:border-ink-700 dark:bg-[#292320]"
                            />
                            <span className="text-xs font-semibold text-ink-500">
                              Mtr
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                          <select
                            value={selectedColorMix}
                            onChange={(e) =>
                              setColorMixInputs((prev) => ({
                                ...prev,
                                [product.id]: e.target.value,
                              }))
                            }
                            aria-label={`Color mix for ${product.title}`}
                            className="h-9 w-full sm:w-auto rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 text-base sm:text-xs font-semibold dark:border-ink-700 dark:bg-[#292320]"
                          >
                            <option value="Assorted Shades">Assorted Shades Mix</option>
                            {product.variants.map((v) => (
                              <option key={v.colorName} value={v.colorName}>
                                Only {v.colorName}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => handleAddToEstimate(product)}
                            className="inline-flex h-10 sm:h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-xs font-bold text-white hover:bg-maroon-700"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {isAdded
                              ? `Update (${selectedMeters} Mtr • ${formatINR(tier.lineTotal)})`
                              : `Add ${selectedMeters} Mtr (${formatINR(tier.lineTotal)})`}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Right: Bulk Quote Tray & Working Form */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 space-y-5 rounded-3xl border border-ivory-300 bg-white p-5 shadow-card sm:p-6 dark:border-ink-700/60 dark:bg-[#201B18]">
              <div className="flex items-center justify-between border-b border-ivory-200 pb-3 dark:border-ink-700">
                <div>
                  <h2 className="font-serif text-xl font-bold">
                    Bulk Estimate Basket
                  </h2>
                  <p className="text-xs text-ink-500">
                    Min {WHOLESALE_MIN_METERS} Mtr per fabric • {summary.totalMeters} Mtr selected
                  </p>
                </div>
                <span className="rounded-xl bg-maroon-50 px-3 py-1 text-sm font-extrabold text-maroon-700 dark:bg-maroon-900/40 dark:text-gold-300">
                  {formatINR(summary.estimatedTotal)}
                </span>
              </div>

              {summary.enriched.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-ivory-300 bg-ivory-50 p-4 text-center text-xs text-ink-500 dark:border-ink-700 dark:bg-[#292320]">
                  Select any fabric from the left (8 – 50 Mtr) to calculate live mill rates and submit your wholesale quote.
                </div>
              ) : (
                <ul className="max-h-56 space-y-2.5 overflow-y-auto pr-1 text-xs">
                  {summary.enriched.map((item) => (
                    <li
                      key={item.product.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-ivory-200 bg-ivory-50 p-2.5 dark:border-ink-700 dark:bg-[#292320]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-ink-900 dark:text-ivory-100">
                          {item.product.title}
                        </p>
                        <p className="text-ink-500">
                          {item.colorMix} • {formatINR(item.tier.unitRatePerMeter)}/m
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={WHOLESALE_MIN_METERS}
                          max={500}
                          value={item.meters}
                          onChange={(e) =>
                            updateDraftMeters(
                              item.product.id,
                              Number(e.target.value),
                              Math.max(
                                WHOLESALE_MIN_METERS,
                                item.product.wholesaleMoqMeters || WHOLESALE_MIN_METERS
                              )
                            )
                          }
                          className="h-7 w-14 rounded-lg border border-ivory-300 bg-white px-1 text-center font-bold dark:border-ink-700 dark:bg-[#201B18]"
                        />
                        <span className="font-semibold">m</span>
                        <span className="w-16 text-right font-bold text-maroon-700 dark:text-gold-300">
                          {formatINR(item.tier.lineTotal)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeDraftItem(item.product.id)}
                          aria-label="Remove wholesale item"
                          className="p-1 text-ink-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleSubmitInquiry} className="space-y-3 border-t border-ivory-200 pt-4 dark:border-ink-700">
                <h3 className="text-xs font-bold uppercase tracking-wider text-maroon-700 dark:text-gold-300">
                  Buyer / Shop Details
                </h3>

                {formError && (
                  <p className="rounded-xl bg-red-50 p-2.5 text-xs font-medium text-red-700">
                    {formError}
                  </p>
                )}

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Shop / Boutique / Family Name *"
                    className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
                  />
                  <input
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Contact Person Name *"
                    className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
                  />
                  <input
                    required
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                    placeholder="10-Digit WhatsApp Mobile *"
                    className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
                  />
                  <input
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    maxLength={15}
                    placeholder="GSTIN (Optional)"
                    className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs font-mono uppercase dark:border-ink-700 dark:bg-[#292320]"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (Optional)"
                    className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
                  />
                  <input
                    required
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => {
                      const p = e.target.value.replace(/\D/g, "");
                      setPincode(p);
                      if (p.length === 6) {
                        const meta = resolveIndianPincodeMeta(p);
                        if (meta?.state) setState(meta.state);
                        if (meta?.city) setCity(meta.city);
                      }
                    }}
                    placeholder="6-Digit PIN Code *"
                    className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs font-mono dark:border-ink-700 dark:bg-[#292320]"
                  />
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City / District *"
                    className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
                  />
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <select
                    value={department}
                    onChange={(e) =>
                      setDepartment(
                        e.target.value as "all" | "men" | "women" | "home" | "wedding"
                      )
                    }
                    className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
                  >
                    <option value="all">Department: Mixed Store</option>
                    <option value="men">Men&apos;s Wear / Suiting</option>
                    <option value="women">Women&apos;s Suits Bulk</option>
                    <option value="home">Bedsheets &amp; Dohars</option>
                    <option value="wedding">Wedding / Shadi Bulk</option>
                  </select>
                  <select
                    value={transportPreference}
                    onChange={(e) => setTransportPreference(e.target.value)}
                    className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
                  >
                    <option value="Transport / Bilty (VRL / TCI)">
                      Transport / Bilty (VRL / TCI)
                    </option>
                    <option value="Pan-India Courier Parcel">
                      Pan-India Courier Parcel
                    </option>
                    <option value="Local Tanda Shop Pickup">
                      Local Tanda Shop Pickup
                    </option>
                  </select>
                </div>

                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Cut length notes (e.g. 2.5m thaan cuts), delivery date, or trade terms..."
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50 p-3 text-xs dark:border-ink-700 dark:bg-[#292320]"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-maroon-600 text-sm font-bold text-white shadow-md hover:bg-maroon-700 disabled:opacity-60"
                >
                  <PackageCheck className="h-4 w-4" />
                  {submitting
                    ? "Generating Proforma..."
                    : `Submit Wholesale Quote (${summary.totalMeters} Mtr)`}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-ink-500">
                  <Truck className="h-3.5 w-3.5 text-maroon-600" />
                  Dispatched within 24–48 hrs from Tanda, Ambedkar Nagar
                </p>
              </form>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

