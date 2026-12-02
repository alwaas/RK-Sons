import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Return, Refund & Exchange Policy",
  description: "7-day easy exchange and return policy for R K & Sons clothing and bedsheets.",
  path: "/return-policy",
});

export default function ReturnPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-5">
      <h1 className="font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
        Return, Refund &amp; Exchange Policy
      </h1>
      <div className="space-y-4 rounded-3xl border border-ivory-300 bg-white p-6 text-sm leading-relaxed text-ink-700 shadow-card dark:border-ink-700/60 dark:bg-[#201B18] dark:text-ink-300">
        <p>
          <strong>1. 7-Day Easy Return / Exchange:</strong> You may request a size exchange or return within <strong>7 days</strong> of delivery if an item is unused, unwashed, unstitched (for suit/shirting/trouser lengths), and has original tags/packaging intact.
        </p>
        <p>
          <strong>2. Non-Returnable Conditions:</strong> Fabric cut, stitched, washed, or altered by a customer/tailor after delivery cannot be returned unless a manufacturing defect was present at delivery.
        </p>
        <p>
          <strong>3. Damaged or Wrong Item:</strong> Please share an unboxing photo/video on WhatsApp (<strong>8887545425</strong>) within 48 hours of delivery for a free replacement or full refund.
        </p>
        <p>
          <strong>4. Refund Timeline:</strong> Approved refunds for Razorpay orders are credited back to the original UPI/card/bank account within 5–7 business days. Tanda COD refunds are settled via UPI or cash exchange at our showroom.
        </p>
        <p>
          <strong>5. Wholesale &amp; Custom-Cut Bulk Orders (8–50 Mtr+):</strong> Fabrics cut to custom lengths (8 Metres or more via our Wholesale Desk) are final sale unless an observable weave defect or short measurement is reported within 48 hours of delivery.
        </p>
      </div>
    </article>
  );
}
