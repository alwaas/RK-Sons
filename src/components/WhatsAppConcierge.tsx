"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, MessageCircle, Shirt, Sparkles, X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { buildWhatsAppUrl } from "@/lib/pricing";

export function WhatsAppConcierge() {
  const { settings } = useStore();
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-20 right-4 z-40 sm:bottom-6 sm:right-6 print:hidden">
      {open && (
        <div className="mb-3 w-72 rounded-3xl border border-ivory-300 bg-white p-4 shadow-2xl dark:border-ink-700 dark:bg-[#201B18]">
          <div className="flex items-center justify-between border-b border-ivory-200 pb-2.5 dark:border-ink-700">
            <div>
              <p className="font-serif text-sm font-bold text-ink-900 dark:text-ivory-50">
                R K &amp; Sons Concierge
              </p>
              <p className="text-[11px] text-ink-500 dark:text-ink-300">
                Direct Tanda Showroom Desk
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp concierge"
              className="rounded-lg p-1 text-ink-500 hover:bg-ivory-100 dark:hover:bg-ink-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2 text-xs">
            <a
              href={buildWhatsAppUrl(
                settings.whatsappPrimary,
                "Namaste R K & Sons! I need assistance with Men's Wear / General Order."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-xl border border-ivory-200 bg-ivory-50 p-2.5 font-semibold text-ink-900 hover:border-emerald-600 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
            >
              <Shirt className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
              <div>
                <p>Men&apos;s Wear &amp; Support</p>
                <p className="text-[10px] text-ink-500">+91 {settings.whatsappPrimary}</p>
              </div>
            </a>

            <a
              href={buildWhatsAppUrl(
                settings.whatsappWomen,
                "Namaste R K & Sons! I would like assistance with Women's Unstitched Cotton & Rayon Suits."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-xl border border-ivory-200 bg-ivory-50 p-2.5 font-semibold text-ink-900 hover:border-emerald-600 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
            >
              <Sparkles className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
              <div>
                <p>Women&apos;s Suits Desk</p>
                <p className="text-[10px] text-ink-500">+91 {settings.whatsappWomen}</p>
              </div>
            </a>

            <Link
              href="/wholesale"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl border border-gold-300/70 bg-gold-50 p-2.5 font-semibold text-maroon-800 hover:bg-gold-100 dark:border-gold-500/30 dark:bg-gold-950/30 dark:text-gold-300"
            >
              <Building2 className="h-4 w-4" />
              <div>
                <p>Wholesale 8–50 Mtr Desk</p>
                <p className="text-[10px] opacity-80">Slab Pricing &amp; Bilty Quote →</p>
              </div>
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open showroom WhatsApp concierge"
        className="inline-flex h-12 items-center gap-2 rounded-full bg-[#15803D] px-4 text-xs font-bold text-white shadow-xl transition hover:bg-[#166534]"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">Showroom Chat</span>
      </button>
    </div>
  );
}
