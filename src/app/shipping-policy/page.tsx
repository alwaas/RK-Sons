import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Shipping & Delivery Policy",
  description: "Pan-India delivery rules, ₹999 free shipping threshold, and Tanda Cash on Delivery policy at R K & Sons.",
  path: "/shipping-policy",
});

export default async function ShippingPolicyPage() {
  const settings = await db.getSettings();
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-5">
      <h1 className="font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
        Shipping &amp; Delivery Policy
      </h1>
      <div className="space-y-4 rounded-3xl border border-ivory-300 bg-white p-6 text-sm leading-relaxed text-ink-700 shadow-card dark:border-ink-700/60 dark:bg-[#201B18] dark:text-ink-300">
        <p>
          <strong>1. Pan-India Shipping Charges:</strong> Orders of{" "}
          <strong>₹{settings.freeShippingThreshold} or more</strong> qualify for{" "}
          <strong>FREE shipping</strong> across India. For orders below ₹{settings.freeShippingThreshold}, a flat shipping fee of{" "}
          <strong>₹{settings.standardShippingFee}</strong> applies.
        </p>
        <p>
          <strong>2. Cash on Delivery (COD — Tanda Area Only):</strong> Cash on Delivery is available exclusively in Tanda and nearby Ambedkar Nagar PIN codes ({settings.codAllowedPincodes.join(", ")}). For all other Indian cities and states, orders are processed via secure Online Payment (UPI, Cards, Netbanking) powered by Razorpay.
        </p>
        <p>
          <strong>3. Dispatch &amp; Delivery Time:</strong> Orders placed before 3:00 PM IST are usually packed and dispatched the same or next business day from our Tanda store. Local Tanda deliveries take 1–2 days; Uttar Pradesh takes 2–4 days; rest of India takes 4–7 business days.
        </p>
        <p>
          <strong>4. Order Tracking:</strong> Once shipped, tracking details are updated in your{" "}
          <Link href="/orders" className="font-semibold text-maroon-600 underline">My Orders / Track Order</Link> page and shared via WhatsApp ({settings.phoneMen}).
        </p>
        <p>
          <strong>5. Wholesale &amp; Bulk Bilty Dispatch (8–50 Mtr+):</strong>{" "}
          Bulk orders submitted through our{" "}
          <Link href="/wholesale" className="font-semibold text-maroon-600 underline">Wholesale Desk</Link>{" "}
          are dispatched via VRL / TCI Transport Bilty, Pan-India Parcel Courier, or Local Tanda Shop Pickup within 24–48 business hours.
        </p>
      </div>
    </article>
  );
}
