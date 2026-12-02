"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MapPin, MessageCircle, Phone, ShieldCheck, Send } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/pricing";
import { BrandLogo } from "./BrandLogo";
import { useStore } from "./StoreProvider";

export function Footer() {
  const { settings, showToast } = useStore();
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact }),
      });
      if (res.ok) {
        setContact("");
        showToast("Subscribed for new arrivals & festive offers!");
      } else {
        showToast("Please enter a valid email or mobile number", "error");
      }
    } catch {
      showToast("Unable to subscribe right now", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="mt-16 border-t border-ivory-300 bg-ivory-200/70 pb-24 print:hidden lg:pb-10 dark:border-ink-700/60 dark:bg-[#171311]">
      {/* Newsletter Band */}
      <div className="border-b border-ivory-300/80 bg-maroon-700 text-ivory-50 dark:border-ink-700/60">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 sm:px-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-serif text-2xl font-bold">
              Get New Suit &amp; Festive Fabric Updates First
            </h2>
            <p className="mt-1 text-sm text-ivory-200">
              Join our WhatsApp / email list for fresh cotton arrivals and seasonal discounts.
            </p>
          </div>
          <form
            onSubmit={handleSubscribe}
            className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Enter email or 10-digit WhatsApp no."
              aria-label="Email or WhatsApp number for newsletter"
              className="h-12 flex-1 rounded-xl bg-white px-4 text-base sm:text-sm text-ink-900 placeholder:text-ink-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gold-500 px-6 text-sm font-bold text-ink-900 transition hover:bg-gold-300 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Joining..." : "Subscribe"}
            </button>
          </form>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-4">
          <BrandLogo />
          <p className="text-sm leading-relaxed text-ink-700 dark:text-ink-300">
            Trusted family clothing &amp; home textile store in Tanda, Ambedkar Nagar. Pure fabrics, honest prices, Pan-India shipping.
          </p>
          <div className="flex items-start gap-2 text-sm text-ink-700 dark:text-ink-300">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-maroon-600 dark:text-gold-300" />
            <span>
              {settings.address} — {settings.pincode}
            </span>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-maroon-700 dark:text-gold-300">
            Departments
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-700 dark:text-ink-300">
            <li><Link href="/mens-pants" className="hover:text-maroon-600">Men&apos;s Pants &amp; Trouser Cloth</Link></li>
            <li><Link href="/mens-cotton-shirts" className="hover:text-maroon-600">Men&apos;s Shirts &amp; Shirting</Link></li>
            <li><Link href="/mens-kurta-pajama" className="hover:text-maroon-600">Men&apos;s Kurta Pajama</Link></li>
            <li><Link href="/unstitched-cotton-suit-material" className="hover:text-maroon-600">Women&apos;s Cotton Suits</Link></li>
            <li><Link href="/unstitched-rayon-suit-material" className="hover:text-maroon-600">Women&apos;s Rayon Suits</Link></li>
            <li><Link href="/bedsheets" className="hover:text-maroon-600">Cotton Bedsheets</Link></li>
            <li><Link href="/home-furnishings" className="hover:text-maroon-600">Dohars &amp; Home Linen</Link></li>
            <li><Link href="/wholesale" className="font-semibold text-maroon-700 hover:underline dark:text-gold-300">Wholesale / Bulk (8–50 Mtr)</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-maroon-700 dark:text-gold-300">
            Policies &amp; Help
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-700 dark:text-ink-300">
            <li><Link href="/orders" className="hover:text-maroon-600">Track My Order</Link></li>
            <li><Link href="/combos" className="hover:text-maroon-600">Value Combos</Link></li>
            <li><Link href="/guides" className="hover:text-maroon-600">Fabric &amp; Cut Calculator</Link></li>
            <li><Link href="/about" className="hover:text-maroon-600">About R K &amp; Sons</Link></li>
            <li><Link href="/contact" className="hover:text-maroon-600">Contact Us</Link></li>
            <li><Link href="/faq" className="hover:text-maroon-600">FAQs (सवाल-जवाब)</Link></li>
            <li><Link href="/shipping-policy" className="hover:text-maroon-600">Shipping &amp; Delivery Policy</Link></li>
            <li><Link href="/return-policy" className="hover:text-maroon-600">Return, Refund &amp; Exchange</Link></li>
            <li><Link href="/privacy-policy" className="hover:text-maroon-600">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-maroon-600">Terms &amp; Conditions</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-maroon-700 dark:text-gold-300">
            Department Contacts
          </h3>
          <div className="rounded-xl border border-ivory-300 bg-white p-3.5 text-sm dark:border-ink-700 dark:bg-[#221D1A]">
            <p className="font-semibold text-ink-900 dark:text-ivory-100">
              Men&apos;s &amp; Primary Support
            </p>
            <a
              href={`tel:+91${settings.phoneMen}`}
              className="mt-1 inline-flex items-center gap-1.5 text-maroon-600 font-semibold dark:text-gold-300"
            >
              <Phone className="h-3.5 w-3.5" /> +91 {settings.phoneMen}
            </a>
          </div>
          <div className="rounded-xl border border-ivory-300 bg-white p-3.5 text-sm dark:border-ink-700 dark:bg-[#221D1A]">
            <p className="font-semibold text-ink-900 dark:text-ivory-100">
              Women&apos;s / Girls&apos; Department
            </p>
            <a
              href={`tel:+91${settings.phoneWomen}`}
              className="mt-1 inline-flex items-center gap-1.5 text-maroon-600 font-semibold dark:text-gold-300"
            >
              <Phone className="h-3.5 w-3.5" /> +91 {settings.phoneWomen}
            </a>
          </div>
          <a
            href={buildWhatsAppUrl(
              settings.whatsappPrimary,
              "Namaste R K & Sons! I would like to inquire about your fabrics."
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#166534]"
          >
            <MessageCircle className="h-4 w-4" />
            Chat on WhatsApp
          </a>
        </div>
      </div>

      {/* Bottom Legal + Payment Badges */}
      <div className="border-t border-ivory-300 px-4 pt-6 dark:border-ink-700/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-xs text-ink-500 sm:flex-row dark:text-ink-300">
          <p>© {new Date().getFullYear()} R K &amp; Sons, Tanda (Ambedkar Nagar, U.P.). All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-ivory-300 bg-white px-2.5 py-1 font-medium text-ink-700 dark:border-ink-700 dark:bg-[#221D1A] dark:text-ivory-200">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Razorpay Secured
            </span>
            <span className="rounded-md border border-ivory-300 bg-white px-2.5 py-1 font-medium text-ink-700 dark:border-ink-700 dark:bg-[#221D1A] dark:text-ivory-200">
              UPI / Cards / Netbanking
            </span>
            <span className="rounded-md border border-ivory-300 bg-white px-2.5 py-1 font-medium text-ink-700 dark:border-ink-700 dark:bg-[#221D1A] dark:text-ivory-200">
              COD in Tanda (224190)
            </span>
          </div>
        </div>
      </div>

      {/* Floating WhatsApp Button (Desktop & Tablet) */}
      <a
        href={buildWhatsAppUrl(
          settings.whatsappPrimary,
          "Namaste R K & Sons! I am browsing your website and have a question."
        )}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-20 right-4 z-30 hidden h-12 items-center gap-2 rounded-full bg-[#16A34A] px-4 text-sm font-bold text-white shadow-lg transition hover:scale-105 hover:bg-[#15803D] lg:bottom-6 lg:inline-flex"
      >
        <MessageCircle className="h-5 w-5" />
        <span>WhatsApp</span>
      </a>
    </footer>
  );
}

