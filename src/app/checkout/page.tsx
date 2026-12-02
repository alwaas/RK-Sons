"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { trackStoreEvent } from "@/lib/analytics";
import { INDIAN_STATES } from "@/lib/constants";
import { tUi } from "@/lib/i18n";
import {
  calculateCartTotals,
  formatINR,
  isCodAvailableForPincode,
  resolveIndianPincodeMeta,
} from "@/lib/pricing";
import type { Order, SavedAddress } from "@/types/store";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: () => void) => void;
    };
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    appliedCoupon,
    setAppliedCoupon,
    settings,
    clearCart,
    showToast,
    lang,
  } = useStore();
  const t = tUi(lang);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("Tanda");
  const [state, setState] = useState("Uttar Pradesh");
  const [pincode, setPincode] = useState("224190");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">("razorpay");
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [couponCodeInput, setCouponCodeInput] = useState(appliedCoupon?.code || "");
  const [couponFeedback, setCouponFeedback] = useState("");
  const [availableCoupons, setAvailableCoupons] = useState<
    { code: string; description: string; minOrderAmount: number }[]
  >([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey] = useState(
    () => `idemp_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  );

  // Simulated Razorpay modal state when RAZORPAY keys are not configured yet
  const [simModalOrder, setSimModalOrder] = useState<Order | null>(null);
  const [verifyingSim, setVerifyingSim] = useState(false);

  const codEligible = isCodAvailableForPincode(pincode, settings);

  useEffect(() => {
    if (!codEligible && paymentMethod === "cod") {
      setPaymentMethod("razorpay");
    }
  }, [codEligible, paymentMethod]);

  useEffect(() => {
    fetch("/api/coupons/validate")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.coupons)) setAvailableCoupons(data.coupons);
      })
      .catch(() => {});

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data?.user) {
          setFullName((prev) => prev || data.user.fullName || "");
          setPhone((prev) => prev || data.user.phone || "");
          setEmail((prev) => prev || data.user.email || "");
          const addrs: SavedAddress[] = Array.isArray(data.user.addresses)
            ? data.user.addresses
            : [];
          setSavedAddresses(addrs);
          const defAddr = addrs.find((a) => a.isDefault) || addrs[0];
          if (defAddr) {
            setLine1((prev) => prev || defAddr.line1 || "");
            setCity(defAddr.city || "Tanda");
            setState(defAddr.state || "Uttar Pradesh");
            setPincode(defAddr.pincode || "224190");
          }
        }
      })
      .catch(() => {});
  }, []);

  const totals = calculateCartTotals(cart, settings, {
    coupon: appliedCoupon,
    paymentMethod,
  });

  const handleApplyCheckoutCoupon = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    setCouponFeedback("");
    if (!code) return;
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal: totals.subtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setCouponFeedback(data.reason || "Invalid coupon code");
        setAppliedCoupon(null);
      } else {
        setAppliedCoupon(data.coupon);
        setCouponCodeInput(data.coupon.code);
        showToast(`Coupon ${data.coupon.code} applied!`);
      }
    } catch {
      setCouponFeedback("Unable to validate coupon right now.");
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
          No Items to Checkout
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Add products to your cart before proceeding to checkout.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex h-12 items-center rounded-xl bg-maroon-600 px-6 text-sm font-bold text-white"
        >
          Browse Shop →
        </Link>
      </div>
    );
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    const toastId = showToast("Placing your order...", "pending");
    trackStoreEvent("begin_checkout", {
      value: totals.total,
      items: cart.map((c) => ({
        item_id: c.sku,
        item_name: c.title,
        price: c.price,
        quantity: c.quantity,
      })),
    });

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingAddress: {
            fullName,
            phone,
            email,
            line1,
            line2,
            landmark,
            city,
            state,
            pincode,
          },
          items: cart.map((c) => ({
            productId: c.productId,
            size: c.size,
            color: c.color,
            quantity: c.quantity,
            customNote: c.customNote || "",
          })),
          couponCode: appliedCoupon?.code || "",
          paymentMethod,
          notes,
          idempotencyKey,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Unable to place order. Check your details.";
        setError(msg);
        showToast(msg, "error", { id: toastId });
        setSubmitting(false);
        return;
      }

      const order: Order = data.order;
      const receiptToken: string = data.receiptToken || "";

      if (paymentMethod === "cod") {
        showToast(`Order ${order.orderNumber} placed!`, "success", { id: toastId });
        clearCart();
        router.push(
          `/order-success?order=${encodeURIComponent(order.orderNumber)}&token=${encodeURIComponent(receiptToken)}`
        );
        return;
      }

      // Online payment via Razorpay
      if (data.razorpayMode === "live_or_test_api" && window.Razorpay && data.razorpayKeyId) {
        showToast("Complete payment in Razorpay window...", "pending", { id: toastId });
        const rzp = new window.Razorpay({
          key: data.razorpayKeyId,
          amount: order.total * 100,
          currency: "INR",
          name: "R K & Sons",
          description: `Order ${order.orderNumber}`,
          order_id: order.razorpayOrderId,
          prefill: {
            name: order.customerName,
            email: order.customerEmail || "",
            contact: order.customerPhone,
          },
          theme: { color: "#6B1D2F" },
          handler: async (response: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) => {
            showToast("Verifying payment...", "pending", { id: toastId });
            const vRes = await fetch("/api/orders/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: order.id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            const vData = await vRes.json().catch(() => ({}));
            if (vRes.ok) {
              showToast(`Payment verified! Order ${order.orderNumber}`, "success", { id: toastId });
              clearCart();
              router.push(
                `/order-success?order=${encodeURIComponent(order.orderNumber)}&token=${encodeURIComponent(vData.receiptToken || receiptToken)}`
              );
            } else {
              setError("Payment verification failed. Please contact support.");
              showToast("Payment verification failed", "error", { id: toastId });
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              setError("Payment was cancelled. You can retry securely.");
              showToast("Payment cancelled — cart preserved", "info", { id: toastId });
              setSubmitting(false);
            },
          },
        });
        rzp.open();
      } else {
        // Test-mode simulator when Razorpay API keys are not yet configured
        showToast("Confirm test-mode payment...", "info", { id: toastId });
        setSimModalOrder(order);
        setSubmitting(false);
      }
    } catch {
      setError("Network error during checkout. Please try again.");
      showToast("Network error during checkout", "error", { id: toastId });
      setSubmitting(false);
    }
  };

  const handleSimulatedPayment = async (success: boolean) => {
    if (!simModalOrder) return;
    setVerifyingSim(true);
    const toastId = showToast("Processing payment verification...", "pending");
    try {
      const res = await fetch("/api/orders/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: simModalOrder.id,
          razorpayOrderId: simModalOrder.razorpayOrderId || "",
          razorpayPaymentId: success ? `pay_sim_${Date.now()}` : "",
          razorpaySignature: success ? "test_mode_verified" : "",
          failed: !success,
        }),
      });
      const data = await res.json();
      setSimModalOrder(null);
      if (success && res.ok && data.verified) {
        showToast(`Order ${simModalOrder.orderNumber} confirmed!`, "success", { id: toastId });
        clearCart();
        router.push(
          `/order-success?order=${encodeURIComponent(simModalOrder.orderNumber)}&token=${encodeURIComponent(data.receiptToken || "")}`
        );
      } else {
        setError(
          "Payment failed in test mode. Your cart is preserved — please retry or choose COD in Tanda."
        );
        showToast("Payment failed — please retry", "error", { id: toastId });
      }
    } catch {
      showToast("Network error verifying payment", "error", { id: toastId });
    } finally {
      setVerifyingSim(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
            {t.secureCheckout}
          </h1>
          <p className="text-xs text-ink-500 dark:text-ink-300">
            Guest checkout enabled • No account required
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
          <Lock className="h-3.5 w-3.5" /> 256-Bit SSL Protected
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleCheckout} className="grid gap-8 lg:grid-cols-12">
        {/* Left: Shipping Address & Payment */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-3xl border border-ivory-300 bg-white p-5 sm:p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <h2 className="font-serif text-xl font-bold text-ink-900 dark:text-ivory-100">
              {t.deliveryAddress}
            </h2>

            {savedAddresses.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setFullName(addr.fullName);
                      setPhone(addr.phone);
                      setLine1(addr.line1);
                      setLine2(addr.line2 || "");
                      setLandmark(addr.landmark || "");
                      setCity(addr.city);
                      setState(addr.state);
                      setPincode(addr.pincode);
                      showToast(`Loaded "${addr.label}" address`);
                    }}
                    className="rounded-xl border border-maroon-200 bg-maroon-50/70 px-3 py-1.5 text-xs font-semibold text-maroon-700 hover:bg-maroon-600 hover:text-white dark:border-gold-400/30 dark:bg-maroon-900/30 dark:text-gold-300"
                  >
                    Use {addr.label}: {addr.city} ({addr.pincode})
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
                  Full Name *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rajesh Verma"
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
                  10-Digit Mobile Number (WhatsApp) *
                </label>
                <input
                  required
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 9839012345"
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
                  Email (Optional, for order receipt)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
                  House / Mohalla / Street Address *
                </label>
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House No., Mohalla, Road Name"
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
                  Area / Ward / Colony (Optional)
                </label>
                <input
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Ward, Post Office, or Colony"
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
                  Landmark (Optional)
                </label>
                <input
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near Temple / Crossing"
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
                  6-Digit PIN Code *
                </label>
                <input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => {
                    const nextPin = e.target.value.replace(/\D/g, "");
                    setPincode(nextPin);
                    if (nextPin.length === 6) {
                      const meta = resolveIndianPincodeMeta(nextPin);
                      if (meta?.state) setState(meta.state);
                      if (meta?.city) setCity(meta.city);
                    }
                  }}
                  placeholder="224190"
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm font-mono dark:border-ink-700 dark:bg-[#292320]"
                />
                {pincode.length === 6 && (
                  <p className="mt-1 text-[11px] font-medium text-ink-500 dark:text-ink-300">
                    {codEligible
                      ? "Tanda Local COD & 1–2 Day Delivery eligible"
                      : "Prepaid Pan-India delivery (3–6 business days)"}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
                  City / Town *
                </label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Tanda"
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
                  State *
                </label>
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
                  Delivery Note (Optional)
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Call before arriving, gift wrap note, etc."
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="rounded-3xl border border-ivory-300 bg-white p-5 sm:p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <h2 className="font-serif text-xl font-bold text-ink-900 dark:text-ivory-100">
              {t.paymentMethod}
            </h2>

            <div className="mt-4 space-y-3">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                  paymentMethod === "razorpay"
                    ? "border-maroon-600 bg-maroon-50/60 dark:bg-maroon-900/30"
                    : "border-ivory-300 dark:border-ink-700"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="razorpay"
                  checked={paymentMethod === "razorpay"}
                  onChange={() => setPaymentMethod("razorpay")}
                  className="mt-1 accent-maroon-600"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-bold text-ink-900 dark:text-ivory-100">
                    <CreditCard className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
                    Pay Online (UPI, PhonePe, GPay, Cards, Netbanking)
                  </div>
                  <p className="mt-0.5 text-xs text-ink-500 dark:text-ink-300">
                    Powered by Razorpay. Available for all Pan-India PIN codes.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
                  !codEligible
                    ? "cursor-not-allowed border-ivory-200 bg-ivory-100/70 opacity-65 dark:border-ink-700/40 dark:bg-[#191513]"
                    : paymentMethod === "cod"
                      ? "cursor-pointer border-maroon-600 bg-maroon-50/60 dark:bg-maroon-900/30"
                      : "cursor-pointer border-ivory-300 dark:border-ink-700"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  disabled={!codEligible}
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mt-1 accent-maroon-600"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-bold text-ink-900 dark:text-ivory-100">
                    <Truck className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
                    Cash on Delivery (COD — Tanda Area Only)
                  </div>
                  {codEligible ? (
                    <p className="mt-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Available for PIN {pincode}! Pay cash/UPI when our delivery arrives.
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-maroon-600 dark:text-gold-300">
                      COD is restricted to Tanda &amp; nearby local PINs ({settings.codAllowedPincodes.slice(0, 4).join(", ")}...). Use Online Payment for PIN {pincode || "other areas"}.
                    </p>
                  )}
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Right: Order Review */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-ivory-300 bg-white p-5 sm:p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <h2 className="font-serif text-xl font-bold text-ink-900 dark:text-ivory-100">
              {t.orderReview} ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </h2>

            <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1 text-sm">
              {cart.map((item) => (
                <li
                  key={`${item.productId}-${item.size}-${item.color}-${item.customNote || ""}`}
                  className="flex items-start justify-between gap-3 border-b border-ivory-200 pb-3 dark:border-ink-700/50"
                >
                  <div>
                    <p className="font-semibold text-ink-900 dark:text-ivory-100">
                      {item.title}
                    </p>
                    <p className="text-xs text-ink-500">
                      {item.color} • {item.size} × {item.quantity}
                    </p>
                    {item.customNote && (
                      <p className="mt-0.5 text-[11px] font-medium text-maroon-700 dark:text-gold-300">
                        Note: {item.customNote}
                      </p>
                    )}
                  </div>
                  <span className="font-bold text-ink-900 dark:text-ivory-100">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Direct Checkout Coupon Bar (for Buy Now & Cart shoppers) */}
            <div className="mt-4 border-t border-ivory-200 pt-3 dark:border-ink-700/50">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCodeInput}
                  onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                  placeholder="Promo code (e.g. RKS10)"
                  aria-label="Coupon code"
                  className="h-9 flex-1 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-xs uppercase dark:border-ink-700 dark:bg-[#292320]"
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponCodeInput("");
                      setCouponFeedback("");
                    }}
                    className="h-9 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleApplyCheckoutCoupon(couponCodeInput)}
                    className="h-9 rounded-xl bg-ink-900 px-3.5 text-xs font-bold text-white hover:bg-maroon-700 dark:bg-gold-500 dark:text-ink-900"
                  >
                    Apply
                  </button>
                )}
              </div>
              {couponFeedback && (
                <p className="mt-1 text-[11px] text-red-600">{couponFeedback}</p>
              )}
              {!appliedCoupon && availableCoupons.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {availableCoupons.map((cpn) => (
                    <button
                      key={cpn.code}
                      type="button"
                      onClick={() => handleApplyCheckoutCoupon(cpn.code)}
                      title={cpn.description}
                      className="rounded-full border border-maroon-200 bg-maroon-50 px-2.5 py-0.5 text-[11px] font-bold text-maroon-700 hover:bg-maroon-600 hover:text-white dark:border-gold-400/30 dark:bg-maroon-900/40 dark:text-gold-300"
                    >
                      {cpn.code} (₹{cpn.minOrderAmount}+)
                    </button>
                  ))}
                </div>
              )}
            </div>

            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-700 dark:text-ink-300">Subtotal</dt>
                <dd className="font-semibold">{formatINR(totals.subtotal)}</dd>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>Coupon Discount ({appliedCoupon?.code})</dt>
                  <dd>-{formatINR(totals.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-700 dark:text-ink-300">Shipping</dt>
                <dd className="font-semibold">
                  {totals.shippingFee === 0 ? "FREE" : formatINR(totals.shippingFee)}
                </dd>
              </div>
              {totals.codFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-700 dark:text-ink-300">COD Handling</dt>
                  <dd>{formatINR(totals.codFee)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-ivory-200 pt-3 text-lg font-extrabold dark:border-ink-700">
                <dt>Total Payable</dt>
                <dd className="text-maroon-700 dark:text-gold-300">
                  {formatINR(totals.total)}
                </dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-maroon-600 text-sm font-bold text-white shadow-md hover:bg-maroon-700 disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {submitting
                ? "Processing Order..."
                : paymentMethod === "cod"
                  ? `Place COD Order (${formatINR(totals.total)})`
                  : `Pay Securely (${formatINR(totals.total)})`}
            </button>

            <div className="mt-4 rounded-2xl border border-ivory-200 bg-ivory-50 p-3 text-xs text-ink-700 dark:border-ink-700 dark:bg-[#292320] dark:text-ink-300">
              <p className="font-semibold text-ink-900 dark:text-ivory-100">
                Estimated Delivery:{" "}
                {codEligible ? "1–2 Days (Tanda Local)" : "3–6 Business Days (Pan-India)"}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                {["GPay", "PhonePe", "Paytm", "UPI", "RuPay", "Visa / Mastercard"].map(
                  (badge) => (
                    <span
                      key={badge}
                      className="rounded border border-ivory-300 bg-white px-2 py-0.5 dark:border-ink-700 dark:bg-[#201B18]"
                    >
                      {badge}
                    </span>
                  )
                )}
              </div>
            </div>

            <p className="mt-3 text-center text-xs text-ink-500 dark:text-ink-300">
              We never store card or UPI details. Razorpay handles all online payments securely.
            </p>
          </div>
        </aside>
      </form>

      {/* Razorpay Test-Mode Simulator Modal (when live/test keys aren't set yet) */}
      {simModalOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Razorpay Test Mode Payment Simulator"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#201B18]">
            <div className="flex items-center justify-between border-b border-ivory-200 pb-3 dark:border-ink-700">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
                  Razorpay Test Mode Preview
                </p>
                <h3 className="font-serif text-xl font-bold">
                  R K &amp; Sons Checkout
                </h3>
              </div>
              <span className="rounded-lg bg-maroon-50 px-2.5 py-1 text-sm font-bold text-maroon-700">
                {formatINR(simModalOrder.total)}
              </span>
            </div>

            <p className="mt-4 text-sm text-ink-700 dark:text-ink-300">
              Order <strong>{simModalOrder.orderNumber}</strong> is ready. Since no live/test Razorpay API keys are configured in <code>.env.local</code> yet, test both payment outcomes below:
            </p>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                disabled={verifyingSim}
                onClick={() => handleSimulatedPayment(true)}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Simulate Payment Success (UPI / Card)
              </button>
              <button
                type="button"
                disabled={verifyingSim}
                onClick={() => handleSimulatedPayment(false)}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-red-300 bg-red-50 text-sm font-bold text-red-700 hover:bg-red-100"
              >
                Simulate Payment Failure
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
