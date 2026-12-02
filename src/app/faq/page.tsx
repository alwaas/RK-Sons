import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Frequently Asked Questions (FAQs)",
  description:
    "Answers about R K & Sons delivery across India, Tanda COD (224190), unstitched cotton suit lengths, wholesale slabs, and return policy.",
  path: "/faq",
});

const FAQS = [
  {
    q: "Is Cash on Delivery (COD) available outside Tanda?",
    a: "Currently, Cash on Delivery (COD) is available only in Tanda & nearby Ambedkar Nagar PIN codes (such as 224190). For all other cities across India, you can pay securely via UPI (GPay/PhonePe/Paytm), Debit/Credit Card, or Netbanking through Razorpay.",
  },
  {
    q: "What are the shipping charges for Pan-India orders?",
    a: "Shipping is completely FREE on orders of ₹999 or above anywhere in India. For orders below ₹999, a flat shipping charge of ₹70 applies.",
  },
  {
    q: "What is the cloth length in women's unstitched cotton & rayon suits?",
    a: "Our standard 3-piece unstitched suits include 2.50 metres top (kurti) cloth, 2.50 metres bottom (salwar/pant) cloth, and a 2.25 metres dupatta — comfortable for all sizes up to 4XL.",
  },
  {
    q: "क्या हम WhatsApp से भी ऑर्डर या कपड़े की जानकारी ले सकते हैं?",
    a: "जी बिल्कुल! आप Men's Clothing और सामान्य सहायता के लिए 8887545425 पर और Women's / Girls' Unstitched Suits के लिए 7860711856 पर कॉल या WhatsApp कर सकते हैं।",
  },
  {
    q: "Can I return or exchange an item if the size doesn't fit?",
    a: "Yes! Unused, unwashed, and unstitched products can be exchanged or returned within 7 days of delivery. Contact us on WhatsApp (8887545425) with your Order Number.",
  },
  {
    q: "Do you supply fabrics in wholesale or bulk for boutiques, shops, or weddings?",
    a: "Yes! Our Wholesale & Bulk Fabric Desk accepts orders starting from a minimum of 8 Metres per fabric up to 50+ Metres slabs with 15%–25% tiered savings, GSTIN billing, and transport/bilty dispatch from Tanda.",
  },
  {
    q: "Can I cancel an unpaid pending order online?",
    a: "Yes. Visit Track My Order (/orders), look up your order with your 10-digit phone number, and click Cancel Order while the status is still pending.",
  },
];

export default function FaqPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl dark:text-ivory-50">
        Frequently Asked Questions (FAQs)
      </h1>
      <div className="space-y-4">
        {FAQS.map((item) => (
          <details
            key={item.q}
            open
            className="rounded-2xl border border-ivory-300 bg-white p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
          >
            <summary className="cursor-pointer font-bold text-ink-900 dark:text-ivory-100">
              {item.q}
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-ink-700 dark:text-ink-300">
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </div>
  );
}
