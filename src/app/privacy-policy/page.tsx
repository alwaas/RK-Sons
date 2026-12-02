import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: "How R K & Sons handles customer data, addresses, and Razorpay payments safely.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-5">
      <h1 className="font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
        Privacy Policy
      </h1>
      <div className="space-y-4 rounded-3xl border border-ivory-300 bg-white p-6 text-sm leading-relaxed text-ink-700 shadow-card dark:border-ink-700/60 dark:bg-[#201B18] dark:text-ink-300">
        <p>
          R K &amp; Sons respects your privacy. We collect only the information needed to fulfill your order and provide customer support — such as your name, mobile number, delivery address, and optional email.
        </p>
        <p>
          <strong>Payment Security:</strong> All online transactions are processed securely via Razorpay. R K &amp; Sons never stores your debit/credit card numbers, CVV, or UPI PINs on our servers.
        </p>
        <p>
          <strong>Cookies &amp; Storage:</strong> We use essential browser storage for your shopping cart, wishlist, and secure HTTP-only session cookies for signed-in accounts.
        </p>
        <p>
          <strong>Wholesale Quotes &amp; Verified Reviews:</strong> Business names, GSTIN (when provided optionally), and transport preferences submitted through our Wholesale Desk are used solely to issue proforma quotes and dispatch bilty shipments. Order numbers submitted for Verified Buyer Reviews are matched privately and never displayed publicly.
        </p>
        <p>
          For privacy or data deletion requests, contact us at <strong>support@rkandsons.in</strong> or +91 8887545425.
        </p>
      </div>
    </article>
  );
}
