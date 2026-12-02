import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms & Conditions",
  description: "Terms of use, pricing, Tanda COD policy, and jurisdiction for R K & Sons.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-5">
      <h1 className="font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
        Terms &amp; Conditions
      </h1>
      <div className="space-y-4 rounded-3xl border border-ivory-300 bg-white p-6 text-sm leading-relaxed text-ink-700 shadow-card dark:border-ink-700/60 dark:bg-[#201B18] dark:text-ink-300">
        <p>
          Welcome to <strong>R K &amp; Sons</strong> (Chintaura Mubarakpur Road, Tanda, Ambedkar Nagar, U.P. 224190). By placing an order on our website, you agree to the terms below.
        </p>
        <p>
          <strong>Pricing &amp; Availability:</strong> All prices are listed in Indian Rupees (INR) inclusive of applicable taxes. Slight color variations may occur due to mobile/monitor screen settings and natural fabric lighting.
        </p>
        <p>
          <strong>Cash on Delivery:</strong> COD is limited to Tanda and eligible local Ambedkar Nagar PIN codes. We reserve the right to confirm COD orders via phone/WhatsApp prior to dispatch.
        </p>
        <p>
          <strong>Wholesale / Bulk Quotes (8–50 Mtr MOQ):</strong> Proforma estimates generated on our Wholesale Desk reflect indicative tiered metre rates; final dispatch invoices &amp; transport bilty terms are confirmed by our Tanda store desk prior to shipment.
        </p>
        <p>
          <strong>Jurisdiction:</strong> Any disputes are subject to the jurisdiction of courts in Ambedkar Nagar, Uttar Pradesh, India.
        </p>
      </div>
    </article>
  );
}

