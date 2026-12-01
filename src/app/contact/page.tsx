"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { buildWhatsAppUrl } from "@/lib/pricing";

export default function ContactPage() {
  const { settings, showToast } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState<"men" | "women" | "home" | "order">("men");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, department, subject, message }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Please check all fields.");
      } else {
        setSent(true);
        setName("");
        setPhone("");
        setEmail("");
        setSubject("");
        setMessage("");
        showToast("Your inquiry has been sent!");
      }
    } catch {
      setError("Network error. Please message us on WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl dark:text-ivory-50">
        Contact R K &amp; Sons
      </h1>
      <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">
        Reach our Men&apos;s or Women&apos;s department directly by call, WhatsApp, or send a message below.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-ivory-300 bg-white p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <p className="text-xs font-bold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
              Men&apos;s Clothing &amp; Primary Support
            </p>
            <p className="mt-1 text-xl font-extrabold">+91 {settings.phoneMen}</p>
            <div className="mt-3 flex gap-2">
              <a
                href={`tel:+91${settings.phoneMen}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ivory-300 px-3.5 text-xs font-bold dark:border-ink-700"
              >
                <Phone className="h-3.5 w-3.5" /> Call Now
              </a>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsappPrimary,
                  "Namaste R K & Sons! I have an inquiry."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 text-xs font-bold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-ivory-300 bg-white p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <p className="text-xs font-bold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
              Women&apos;s / Girls&apos; Clothing Department
            </p>
            <p className="mt-1 text-xl font-extrabold">+91 {settings.phoneWomen}</p>
            <div className="mt-3 flex gap-2">
              <a
                href={`tel:+91${settings.phoneWomen}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ivory-300 px-3.5 text-xs font-bold dark:border-ink-700"
              >
                <Phone className="h-3.5 w-3.5" /> Call Now
              </a>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsappWomen,
                  "Namaste Women's Dept (R K & Sons)! I have an inquiry about unstitched suits."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 text-xs font-bold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-ivory-300 bg-white p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-maroon-600 dark:text-gold-300">
              <MapPin className="h-4 w-4" /> Showroom Address
            </p>
            <p className="mt-2 text-sm text-ink-700 dark:text-ink-300">
              {settings.address} — {settings.pincode}
            </p>
            <p className="mt-1 text-xs text-ink-500">Open All Days: 9:30 AM – 8:30 PM</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${settings.address}, ${settings.pincode}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center rounded-xl border border-ivory-300 px-3 text-xs font-bold hover:bg-ivory-100 dark:border-ink-700"
              >
                Open in Google Maps ↗
              </a>
              <Link
                href="/wholesale"
                className="inline-flex h-9 items-center rounded-xl bg-maroon-600 px-3 text-xs font-bold text-white hover:bg-maroon-700"
              >
                Wholesale / Bulk (8–50 Mtr) →
              </Link>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-ivory-300 bg-white p-6 shadow-card lg:col-span-7 dark:border-ink-700/60 dark:bg-[#201B18]"
        >
          <h2 className="font-serif text-2xl font-bold">Send Us a Message</h2>
          {sent && (
            <p className="rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
              Thank you! Your message has been received. Our team will respond shortly.
            </p>
          )}
          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name *"
              className="h-11 rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-sm dark:border-ink-700 dark:bg-[#292320]"
            />
            <input
              required
              type="tel"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="10-digit Mobile Number *"
              className="h-11 rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-sm dark:border-ink-700 dark:bg-[#292320]"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (Optional)"
              className="h-11 rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-sm dark:border-ink-700 dark:bg-[#292320]"
            />
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value as typeof department)}
              className="h-11 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
            >
              <option value="men">Men&apos;s Department</option>
              <option value="women">Women&apos;s / Girls&apos; Department</option>
              <option value="home">Bedsheets &amp; Home</option>
              <option value="order">Order Support</option>
            </select>
          </div>

          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject (e.g. Bulk wedding order inquiry)"
            className="h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-sm dark:border-ink-700 dark:bg-[#292320]"
          />

          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your question or requirement..."
            className="w-full rounded-xl border border-ivory-300 bg-ivory-50 p-3.5 text-sm dark:border-ink-700 dark:bg-[#292320]"
          />

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-maroon-600 px-6 text-sm font-bold text-white hover:bg-maroon-700"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Sending..." : "Submit Inquiry"}
          </button>
        </form>
      </div>
    </div>
  );
}
