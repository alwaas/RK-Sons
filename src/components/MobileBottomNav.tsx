"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, MessageCircle, ShoppingBag, PackageSearch } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/pricing";
import { useStore } from "./StoreProvider";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { cartCount, settings } = useStore();

  // Hide on product detail page because PDP has its own sticky Add to Cart bar
  if (pathname?.startsWith("/products/")) return null;

  return (
    <nav
      aria-label="Mobile Quick Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-ivory-300 bg-ivory-50/[0.98] pb-[env(safe-area-inset-bottom)] print:hidden lg:hidden dark:border-ink-700 dark:bg-[#1A1614]/[0.98]"
    >
      <Link
        href="/"
        className={`flex flex-col items-center justify-center py-2 text-[11px] font-medium ${
          pathname === "/"
            ? "text-maroon-600 dark:text-gold-300"
            : "text-ink-700 dark:text-ink-300"
        }`}
      >
        <Home className="h-5 w-5" />
        <span className="mt-0.5">Home</span>
      </Link>

      <Link
        href="/shop"
        className={`flex flex-col items-center justify-center py-2 text-[11px] font-medium ${
          pathname === "/shop"
            ? "text-maroon-600 dark:text-gold-300"
            : "text-ink-700 dark:text-ink-300"
        }`}
      >
        <LayoutGrid className="h-5 w-5" />
        <span className="mt-0.5">Shop</span>
      </Link>

      <Link
        href="/orders"
        className={`flex flex-col items-center justify-center py-2 text-[11px] font-medium ${
          pathname === "/orders"
            ? "text-maroon-600 dark:text-gold-300"
            : "text-ink-700 dark:text-ink-300"
        }`}
      >
        <PackageSearch className="h-5 w-5" />
        <span className="mt-0.5">Orders</span>
      </Link>

      <a
        href={buildWhatsAppUrl(
          settings.whatsappPrimary,
          "Namaste R K & Sons! Please help me with product details."
        )}
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-col items-center justify-center py-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="mt-0.5">WhatsApp</span>
      </a>

      <Link
        href="/cart"
        className={`relative flex flex-col items-center justify-center py-2 text-[11px] font-medium ${
          pathname === "/cart"
            ? "text-maroon-600 dark:text-gold-300"
            : "text-ink-700 dark:text-ink-300"
        }`}
      >
        <ShoppingBag className="h-5 w-5" />
        {cartCount > 0 && (
          <span className="absolute right-3 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-maroon-600 px-1 text-[10px] font-bold text-white">
            {cartCount}
          </span>
        )}
        <span className="mt-0.5">Cart</span>
      </Link>
    </nav>
  );
}

