"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { buildWhatsAppUrl } from "@/lib/pricing";
import { BrandLogo } from "./BrandLogo";
import { useStore } from "./StoreProvider";

export function Header() {
  const router = useRouter();
  const { cartCount, wishlist, darkMode, toggleDarkMode, lang, toggleLang, settings } =
    useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <>
      {/* Announcement Bar */}
      <div className="bg-maroon-700 text-ivory-50 text-xs sm:text-[13px] py-2 px-3">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
          <p className="truncate font-medium">
            {lang === "hi"
              ? "₹999+ पर मुफ़्त डिलीवरी (पूरे भारत में) • टांडा (224190) में COD उपलब्ध"
              : settings.announcementText}
          </p>
          <a
            href={buildWhatsAppUrl(
              settings.whatsappPrimary,
              "Namaste R K & Sons! I need help with an order or fabric inquiry."
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full bg-gold-500/20 px-2.5 py-0.5 font-semibold text-gold-300 hover:bg-gold-500/30"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            WhatsApp: {settings.phoneMen}
          </a>
        </div>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-ivory-300/80 bg-ivory-50/[0.98] dark:border-ink-700/60 dark:bg-[#1A1614]/[0.98]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-ivory-300 text-ink-900 hover:bg-ivory-200 lg:hidden dark:border-ink-700 dark:text-ivory-100 dark:hover:bg-ink-700/40"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandLogo />
          </div>

          {/* Desktop Search */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-md items-center relative"
          >
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === "hi"
                  ? "कॉटन सूट, शर्ट, कुर्ता पजामा, बेडशीट खोजें..."
                  : "Search cotton suits, shirts, kurta pajama, bedsheets..."
              }
              aria-label="Search products"
              className="h-10 w-full rounded-full border border-ivory-300 bg-white pl-10 pr-4 text-sm text-ink-900 placeholder:text-ink-500 focus:border-maroon-600 focus:outline-none dark:border-ink-700 dark:bg-[#241F1C] dark:text-ivory-100"
            />
          </form>

          {/* Action Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-700 hover:bg-ivory-200 md:hidden dark:text-ivory-200 dark:hover:bg-ink-700/40"
              aria-label="Toggle search"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex h-10 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-ink-700 hover:bg-ivory-200 dark:text-ivory-200 dark:hover:bg-ink-700/40"
              title="Switch English / Hindi labels"
              aria-label="Toggle language"
            >
              <Languages className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
              <span>{lang === "en" ? "हिं/EN" : "EN/हिं"}</span>
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-700 hover:bg-ivory-200 dark:text-ivory-200 dark:hover:bg-ink-700/40"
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
              href="/account#wishlist"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-700 hover:bg-ivory-200 dark:text-ivory-200 dark:hover:bg-ink-700/40"
              aria-label={`Wishlist (${wishlist.length})`}
            >
              <Heart className="h-5 w-5" />
              {wishlist.length > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-ink-900">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              className="relative inline-flex h-10 items-center gap-1.5 rounded-xl bg-maroon-600 px-3 text-sm font-semibold text-ivory-50 shadow-sm hover:bg-maroon-700"
              aria-label={`Cart (${cartCount} items)`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-xs font-bold tabular-nums text-ink-900">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>

        {/* Desktop Category Nav */}
        <nav
          aria-label="Categories"
          className="hidden lg:block border-t border-ivory-200 dark:border-ink-700/40"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-2">
            <ul className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {CATEGORY_NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-ink-700 transition-colors hover:bg-maroon-50 hover:text-maroon-700 dark:text-ivory-200 dark:hover:bg-maroon-900/40 dark:hover:text-gold-300"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-4 text-xs font-medium text-ink-500 dark:text-ink-300">
              <Link href="/orders" className="hover:text-maroon-600 dark:hover:text-gold-300">
                Track Order
              </Link>
              <Link href="/contact" className="hover:text-maroon-600 dark:hover:text-gold-300">
                Contact Us
              </Link>
              <Link href="/admin" className="hover:text-maroon-600 dark:hover:text-gold-300">
                Admin
              </Link>
            </div>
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
                className="h-11 flex-1 rounded-xl border border-ivory-300 bg-white px-3.5 text-sm text-ink-900 dark:border-ink-700 dark:bg-[#241F1C] dark:text-ivory-100"
              />
              <button
                type="submit"
                className="h-11 rounded-xl bg-maroon-600 px-4 text-sm font-semibold text-white"
              >
                Go
              </button>
            </div>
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
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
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

