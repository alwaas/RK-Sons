"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Heart,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
  X,
  PhoneCall,
  Languages,
} from "lucide-react";
import { CATEGORY_NAV } from "@/lib/constants";
import { buildWhatsAppUrl, formatINR } from "@/lib/pricing";
import { BrandLogo } from "./BrandLogo";
import { useStore } from "./StoreProvider";

export interface SearchPreviewItem {
  id: string;
  title: string;
  slug: string;
  price: number;
  fabric: string;
  categoryName: string;
  image: string;
}

export function Header({
  searchItems = [],
}: {
  searchItems?: SearchPreviewItem[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    cartCount,
    wishlist,
    darkMode,
    toggleDarkMode,
    lang,
    toggleLang,
    settings,
    openCartDrawer,
  } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return searchItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.fabric.toLowerCase().includes(q) ||
          item.categoryName.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [searchItems, searchQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setSearchFocused(false);
    setMenuOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <>
      {/* Announcement & Top Utility Strip */}
      <div className="overflow-x-clip bg-maroon-800 text-ivory-50 text-[11px] sm:text-xs py-2 px-3 sm:px-4 print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 min-w-0">
          <p className="min-w-0 flex-1 truncate font-medium tracking-wide text-ivory-100">
            {lang === "hi"
              ? "₹999+ पर पूरे भारत में मुफ़्त डिलीवरी • शुद्ध कॉटन व रेयॉन फैब्रिक • कोड RKS10"
              : "Free Pan-India Shipping ₹999+ • Pure Cotton, Rayon & Handloom • Code RKS10"}
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden lg:flex items-center gap-3 text-[11px] font-medium text-ivory-200/90">
              <Link href="/guides" className="whitespace-nowrap hover:text-gold-300 transition-colors">
                Fabric Guides
              </Link>
              <span className="text-ivory-300/30" aria-hidden="true">|</span>
              <Link href="/orders" className="whitespace-nowrap hover:text-gold-300 transition-colors">
                Track Order
              </Link>
              <span className="text-ivory-300/30" aria-hidden="true">|</span>
              <Link href="/contact" className="whitespace-nowrap hover:text-gold-300 transition-colors">
                Contact
              </Link>
              <span className="text-ivory-300/30" aria-hidden="true">|</span>
              <Link href="/admin" className="whitespace-nowrap hover:text-gold-300 transition-colors">
                Admin
              </Link>
            </div>
            <a
              href={buildWhatsAppUrl(
                settings.whatsappPrimary,
                "Namaste R K & Sons! I need help with an order or fabric inquiry."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-gold-500/20 px-3 py-0.5 text-[11px] font-semibold text-gold-300 transition hover:bg-gold-500/30"
            >
              <PhoneCall className="h-3 w-3" />
              Stylist: {settings.phoneMen}
            </a>
          </div>
        </div>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 overflow-x-clip border-b border-ivory-300/80 bg-ivory-50/95 backdrop-blur-md print:hidden dark:border-ink-700/60 dark:bg-[#1A1614]/95">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 px-2.5 sm:gap-3 sm:px-6 min-w-0">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-ivory-300 text-ink-900 hover:bg-ivory-200 lg:hidden dark:border-ink-700 dark:text-ivory-100 dark:hover:bg-ink-700/40"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandLogo />
          </div>

          {/* Desktop Search with Live Suggestions */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-md items-center relative"
          >
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-500" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === "hi"
                  ? "कॉटन सूट, शर्ट, कुर्ता पजामा, बेडशीट खोजें..."
                  : "Search cotton suits, shirts, kurta pajama, bedsheets..."
              }
              aria-label="Search products"
              className="h-10 w-full rounded-full border border-ivory-300 bg-white pl-10 pr-4 text-sm text-ink-900 placeholder:text-ink-500 focus:border-maroon-600 focus:outline-none dark:border-ink-700 dark:bg-[#241F1C] dark:text-ivory-100"
            />

            {searchFocused && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-ivory-300 bg-white shadow-2xl dark:border-ink-700 dark:bg-[#201B18]">
                <ul className="divide-y divide-ivory-200 dark:divide-ink-700/50">
                  {suggestions.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setSearchFocused(false)}
                        className="flex items-center gap-3 p-2.5 hover:bg-ivory-100 dark:hover:bg-[#292320]"
                      >
                        <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-ivory-100">
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink-900 dark:text-ivory-100">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-ink-500">
                            {item.fabric} • {item.categoryName}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-maroon-700 dark:text-gold-300">
                          {formatINR(item.price)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <button
                  type="submit"
                  className="block w-full bg-ivory-100 py-2.5 text-center text-xs font-bold text-maroon-700 hover:bg-ivory-200 dark:bg-[#292320] dark:text-gold-300"
                >
                  View all results for &ldquo;{searchQuery.trim()}&rdquo; →
                </button>
              </div>
            )}
          </form>

          {/* Action Icons */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-ink-700 hover:bg-ivory-200 md:hidden dark:text-ivory-200 dark:hover:bg-ink-700/40"
              aria-label="Toggle search"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={toggleLang}
              className="hidden sm:inline-flex h-10 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-ink-700 hover:bg-ivory-200 dark:text-ivory-200 dark:hover:bg-ink-700/40"
              title="Switch English / Hindi labels"
              aria-label="Toggle language"
            >
              <Languages className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
              <span>{lang === "en" ? "हिं/EN" : "EN/हिं"}</span>
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-700 hover:bg-ivory-200 dark:text-ivory-200 dark:hover:bg-ink-700/40"
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {darkMode ? <Sun className="h-5 w-5 text-gold-300" /> : <Moon className="h-5 w-5" />}
            </button>

            <Link
              href="/account"
              className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-700 hover:bg-ivory-200 dark:text-ivory-200 dark:hover:bg-ink-700/40"
              aria-label="My Account"
            >
              <User className="h-5 w-5" />
            </Link>

            <Link
              href="/wishlist"
              className="relative inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-ink-700 hover:bg-ivory-200 dark:text-ivory-200 dark:hover:bg-ink-700/40"
              aria-label={`Wishlist (${wishlist.length})`}
            >
              <Heart className="h-5 w-5" />
              {wishlist.length > 0 && (
                <span className="absolute right-0.5 top-0.5 sm:right-1 sm:top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-ink-900">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openCartDrawer}
              className="relative inline-flex h-9 sm:h-10 items-center gap-1 sm:gap-1.5 rounded-xl bg-maroon-600 px-2 sm:px-3 text-sm font-semibold text-ivory-50 shadow-sm hover:bg-maroon-700"
              aria-label={`Open Bag (${cartCount} items)`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-xs font-bold tabular-nums text-ink-900">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Category Nav — Editorial Single Row */}
        <nav
          aria-label="Categories"
          className="hidden lg:block border-t border-ivory-200/80 bg-white/60 dark:border-ink-700/40 dark:bg-[#1D1815]/60"
        >
          <div className="mx-auto max-w-7xl px-4 xl:px-6">
            <ul className="flex items-center justify-center gap-0.5 xl:gap-2 py-1.5">
              {CATEGORY_NAV.map((item) => {
                const isActive = pathname === item.href;
                const isWholesale = item.href === "/wholesale";
                return (
                  <li key={item.href} className="shrink-0">
                    <Link
                      href={item.href}
                      className={
                        isWholesale
                          ? `ml-1.5 inline-flex items-center whitespace-nowrap rounded-full border px-3 py-1 text-[12px] font-bold tracking-wide transition-all ${
                              isActive
                                ? "border-maroon-600 bg-maroon-600 text-white shadow-sm"
                                : "border-gold-500/60 bg-gold-100/70 text-maroon-800 hover:border-maroon-600 hover:bg-maroon-600 hover:text-white dark:border-gold-400/50 dark:bg-gold-500/15 dark:text-gold-300 dark:hover:bg-gold-500 dark:hover:text-ink-900"
                            }`
                          : `inline-flex items-center whitespace-nowrap border-b-2 px-2.5 xl:px-3 py-2 text-[13px] tracking-[0.01em] transition-colors ${
                              isActive
                                ? "border-maroon-600 font-bold text-maroon-700 dark:border-gold-400 dark:text-gold-300"
                                : "border-transparent font-medium text-ink-700 hover:border-maroon-500/60 hover:text-maroon-700 dark:text-ivory-200 dark:hover:border-gold-400/60 dark:hover:text-gold-300"
                            }`
                      }
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        {/* Mobile Expandable Search */}
        {searchOpen && (
          <form
            onSubmit={handleSearch}
            className="border-t border-ivory-200 bg-ivory-50 p-3 md:hidden dark:border-ink-700 dark:bg-[#1A1614]"
          >
            <div className="flex gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shirts, cotton suits, bedsheets..."
                autoFocus
                className="h-11 flex-1 rounded-xl border border-ivory-300 bg-white px-3.5 text-base sm:text-sm text-ink-900 dark:border-ink-700 dark:bg-[#241F1C] dark:text-ivory-100"
              />
              <button
                type="submit"
                className="h-11 rounded-xl bg-maroon-600 px-4 text-sm font-semibold text-white"
              >
                Go
              </button>
            </div>
            {suggestions.length > 0 && (
              <ul className="mt-2 divide-y divide-ivory-200 rounded-xl border border-ivory-300 bg-white dark:divide-ink-700 dark:border-ink-700 dark:bg-[#201B18]">
                {suggestions.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <span className="truncate font-semibold">{item.title}</span>
                      <span className="ml-2 font-bold text-maroon-700 dark:text-gold-300">
                        {formatINR(item.price)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </form>
        )}
      </header>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-ivory-50 p-5 shadow-2xl dark:bg-[#1A1614]">
            <div className="flex items-center justify-between border-b border-ivory-200 pb-4 dark:border-ink-700">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-700 hover:bg-ivory-200 dark:text-ivory-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto space-y-1">
              <div className="mb-3 grid grid-cols-2 gap-2 px-1">
                <button
                  type="button"
                  onClick={toggleLang}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 text-xs font-bold text-ink-800 dark:border-ink-700 dark:bg-[#241F1C] dark:text-ivory-100"
                >
                  <Languages className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
                  <span>{lang === "en" ? "हिंदी / EN" : "English / हिं"}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 text-xs font-bold text-ink-800 dark:border-ink-700 dark:bg-[#241F1C] dark:text-ivory-100"
                >
                  {darkMode ? (
                    <>
                      <Sun className="h-4 w-4 text-gold-300" /> Light
                    </>
                  ) : (
                    <>
                      <Moon className="h-4 w-4 text-maroon-600" /> Dark
                    </>
                  )}
                </button>
              </div>

              <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-ink-500">
                Shop Categories
              </p>
              {CATEGORY_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-3 py-3 text-base font-medium text-ink-900 hover:bg-maroon-50 hover:text-maroon-700 dark:text-ivory-100 dark:hover:bg-maroon-900/40"
                >
                  {item.label}
                </Link>
              ))}

              <div className="my-3 border-t border-ivory-200 pt-3 dark:border-ink-700">
                <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-ink-500">
                  Customer Support
                </p>
                {[
                  { label: "Wholesale / Bulk (8–50 Mtr)", href: "/wholesale" },
                  { label: "Value Combos & Packs", href: "/combos" },
                  { label: "Saved Wishlist", href: "/wishlist" },
                  { label: "Fabric & Size Guides", href: "/guides" },
                  { label: "Track Order / My Orders", href: "/orders" },
                  { label: "Login / Account", href: "/account" },
                  { label: "About R K & Sons", href: "/about" },
                  { label: "Contact Store", href: "/contact" },
                  { label: "FAQs", href: "/faq" },
                  { label: "Admin Dashboard", href: "/admin" },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ivory-200 dark:text-ivory-200 dark:hover:bg-ink-700/40"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="border-t border-ivory-200 pt-4 text-xs text-ink-500 dark:border-ink-700 dark:text-ink-300 space-y-1">
              <p className="font-semibold text-ink-900 dark:text-ivory-100">
                Direct Store WhatsApp:
              </p>
              <p>Men&apos;s Dept: {settings.phoneMen}</p>
              <p>Women&apos;s Dept: {settings.phoneWomen}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
