"use client";

import React from "react";
import { Printer } from "lucide-react";

export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-ivory-300 bg-white px-5 text-sm font-bold text-ink-900 hover:bg-ivory-100 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-100"
    >
      <Printer className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
      Print / Save Invoice
    </button>
  );
}

