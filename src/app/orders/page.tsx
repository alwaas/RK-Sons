"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, PackageSearch, Printer, RotateCcw, Truck, XCircle } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { tUi } from "@/lib/i18n";
import { formatINR } from "@/lib/pricing";
import type { Order } from "@/types/store";

const STATUS_STEPS = ["pending", "confirmed", "shipped", "delivered"] as const;

export default function OrdersPage() {
  const { addToCart, showToast, lang } = useStore();
  const t = tUi(lang);
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCancelOrder = async (order: Order) => {
    const res = await fetch("/api/orders/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: order.orderNumber,
        phone: phone || order.customerPhone,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Unable to cancel order", "error");
      return;
    }
    showToast(`Order ${order.orderNumber} cancelled`, "info");
    if (trackedOrder?.id === order.id && data.order) {
      setTrackedOrder(data.order);
    }
    if (data.order) {
      setMyOrders((prev) =>
        prev.map((o) => (o.id === order.id ? data.order : o))
      );
    }
  };

  const handleReorder = (order: Order) => {
    order.items.forEach((item, idx) => {
      addToCart(item, { openDrawer: idx === order.items.length - 1 });
    });
    showToast(`Added ${order.items.length} item(s) back to your bag`);
  };

  useEffect(() => {
    fetch("/api/orders/track")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.orders)) setMyOrders(data.orders);
      })
      .catch(() => {});
  }, []);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setTrackedOrder(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(
          orderNumber
        )}&phone=${encodeURIComponent(phone)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to find order.");
      } else {
        setTrackedOrder(data.order);
      }
    } catch {
      setError("Network error while tracking order.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-10">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
          {t.trackOrderHeading}
        </h1>
        <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">
          Enter your Order Number (for example, <code>RKS-2026-1001</code> with phone <code>9839012345</code>) to check live status.
        </p>
      </div>

      {/* Track Form */}
      <form
        onSubmit={handleTrack}
        className="grid gap-3 rounded-3xl border border-ivory-300 bg-white p-5 shadow-card sm:grid-cols-3 dark:border-ink-700/60 dark:bg-[#201B18]"
      >
        <input
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
          placeholder="Order No. (e.g. RKS-2026-1001)"
          aria-label="Order Number"
          className="h-11 rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm uppercase dark:border-ink-700 dark:bg-[#292320]"
        />
        <input
          required
          type="tel"
          maxLength={10}
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
          placeholder="10-digit Checkout Phone"
          aria-label="Mobile number"
          className="h-11 rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-maroon-600 text-sm font-bold text-white hover:bg-maroon-700"
        >
          <PackageSearch className="h-4 w-4" />
          {loading ? "Checking..." : "Track Order"}
        </button>
      </form>

      {error && (
        <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {trackedOrder && (
        <OrderCard
          order={trackedOrder}
          onCancel={handleCancelOrder}
          onReorder={handleReorder}
        />
      )}

      {/* Logged-in Orders */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold text-ink-900 dark:text-ivory-100">
            Account Order History
          </h2>
          <Link href="/login" className="text-sm font-semibold text-maroon-600 hover:underline">
            Sign In / Switch Account →
          </Link>
        </div>
        {myOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-ivory-300 bg-white p-6 text-sm text-ink-500 dark:border-ink-700 dark:bg-[#201B18]">
            Sign in to view your saved account orders, or use the order tracker above for guest orders.
          </div>
        ) : (
          <div className="space-y-4">
            {myOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onCancel={handleCancelOrder}
                onReorder={handleReorder}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function OrderCard({
  order,
  onCancel,
  onReorder,
}: {
  order: Order;
  onCancel: (o: Order) => void;
  onReorder: (o: Order) => void;
}) {
  const [showReceipt, setShowReceipt] = useState(false);
  const stepIdx = STATUS_STEPS.indexOf(
    order.orderStatus as (typeof STATUS_STEPS)[number]
  );
  const taxableValue = Math.round(order.total / 1.05);
  const gstAmount = order.total - taxableValue;

  return (
    <div className="rounded-3xl border border-ivory-300 bg-white p-5 sm:p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ivory-200 pb-3 dark:border-ink-700">
        <div>
          <p className="font-mono text-base font-bold text-maroon-700 dark:text-gold-300">
            {order.orderNumber}
          </p>
          <p className="text-xs text-ink-500">
            Placed on {new Date(order.createdAt).toLocaleDateString("en-IN")} •{" "}
            {order.paymentMethod === "cod" ? "COD (Tanda)" : "Razorpay"}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-extrabold">{formatINR(order.total)}</p>
          <span className="inline-block rounded-full bg-maroon-50 px-3 py-0.5 text-xs font-bold capitalize text-maroon-700 dark:bg-maroon-900/40 dark:text-gold-300">
            {order.orderStatus}
          </span>
        </div>
      </div>

      {/* Status Timeline */}
      {order.orderStatus !== "cancelled" && order.orderStatus !== "refunded" && (
        <div className="my-5 grid grid-cols-4 gap-1.5 sm:gap-2 text-center text-[11px] sm:text-xs">
          {STATUS_STEPS.map((st, idx) => {
            const done = stepIdx >= idx;
            return (
              <div key={st} className="flex flex-col items-center gap-1">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full ${
                    done
                      ? "bg-emerald-600 text-white"
                      : "bg-ivory-200 text-ink-500 dark:bg-ink-700"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <span className="capitalize font-medium">{st}</span>
              </div>
            );
          })}
        </div>
      )}

      {order.trackingNumber && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-ivory-100 px-3 py-2 text-xs font-semibold dark:bg-[#292320]">
          <span className="inline-flex items-center gap-1.5">
            <Truck className="h-4 w-4 text-maroon-600" />
            Tracking ID: <span className="font-mono">{order.trackingNumber}</span>
          </span>
          {order.trackingUrl && /^https?:\/\//i.test(order.trackingUrl) && (
            <a
              href={order.trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-maroon-600 underline hover:text-maroon-800 dark:text-gold-300"
            >
              Track Shipment ↗
            </a>
          )}
        </div>
      )}

      <ul className="space-y-1 text-sm text-ink-700 dark:text-ink-300">
        {order.items.map((item, idx) => (
          <li key={idx}>
            • {item.title} ({item.color}, {item.size}) × {item.quantity}
            {item.customNote ? ` — Note: ${item.customNote}` : ""}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap gap-2.5 border-t border-ivory-200 pt-3 dark:border-ink-700/60 print:hidden">
        <button
          type="button"
          onClick={() => onReorder(order)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-maroon-600 px-3.5 text-xs font-bold text-white hover:bg-maroon-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Buy Again
        </button>
        <button
          type="button"
          onClick={() => setShowReceipt((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-xs font-bold text-ink-800 hover:bg-ivory-200 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
        >
          <Printer className="h-3.5 w-3.5 text-maroon-600 dark:text-gold-300" />
          {showReceipt ? "Hide Tax Receipt" : "Tax Invoice / Receipt"}
        </button>
        {order.orderStatus === "pending" && (
          <button
            type="button"
            onClick={() => onCancel(order)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3.5 text-xs font-bold text-red-700 hover:bg-red-100"
          >
            <XCircle className="h-3.5 w-3.5" />
            Cancel Order
          </button>
        )}
      </div>

      {showReceipt && (
        <div className="mt-4 rounded-2xl border border-ivory-300 bg-ivory-50 p-4 text-xs space-y-2 dark:border-ink-700 dark:bg-[#292320]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ivory-200 pb-2 dark:border-ink-700">
            <div>
              <p className="font-serif text-sm font-bold text-maroon-700 dark:text-gold-300">
                R K &amp; Sons — Retail Tax Receipt
              </p>
              <p className="text-[11px] text-ink-500">
                Chintaura Mubarakpur Road, Tanda, Ambedkar Nagar, U.P. 224190
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-ink-900 px-3 py-1 text-[11px] font-bold text-white print:hidden"
            >
              Print / Save PDF
            </button>
          </div>
          <div className="grid gap-1 sm:grid-cols-2 text-ink-700 dark:text-ink-300">
            <p><strong>Billed To:</strong> {order.customerName} (+91 {order.customerPhone})</p>
            <p><strong>HSN / SAC:</strong> 5208 / 5407 (Textiles • 5% GST Incl.)</p>
            <p><strong>Ship To:</strong> {order.shippingAddress.line1}, {order.shippingAddress.city} - {order.shippingAddress.pincode}</p>
            <p>
              <strong>Taxable:</strong> {formatINR(taxableValue)} +{" "}
              <strong>GST (5% Incl.):</strong> {formatINR(gstAmount)} ={" "}
              <strong className="text-maroon-700 dark:text-gold-300">{formatINR(order.total)}</strong>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
