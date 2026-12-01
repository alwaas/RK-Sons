"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { CartItem, Coupon, StoreSettings } from "@/types/store";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";

interface ToastMessage {
  id: string;
  text: string;
  tone?: "success" | "error" | "info";
}

interface StoreContextValue {
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  appliedCoupon: Coupon | null;
  darkMode: boolean;
  lang: "en" | "hi";
  settings: StoreSettings;
  cartCount: number;
  cartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  addToCart: (item: CartItem, options?: { openDrawer?: boolean }) => void;
  updateCartQty: (productId: string, size: string, color: string, qty: number, customNote?: string) => void;
  updateCartItemNote: (productId: string, size: string, color: string, oldNote: string | undefined, nextNote: string) => void;
  removeFromCart: (productId: string, size: string, color: string, customNote?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  recordViewed: (productId: string) => void;
  setAppliedCoupon: (coupon: Coupon | null) => void;
  toggleDarkMode: () => void;
  toggleLang: () => void;
  showToast: (text: string, tone?: ToastMessage["tone"]) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = "rks_cart_v1";
const WISHLIST_KEY = "rks_wishlist_v1";
const VIEWED_KEY = "rks_viewed_v1";
const THEME_KEY = "rks_theme_v1";
const LANG_KEY = "rks_lang_v1";

export function StoreProvider({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings?: StoreSettings;
}) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const settings = initialSettings || DEFAULT_STORE_SETTINGS;

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) setCart(JSON.parse(savedCart));

      const savedWish = localStorage.getItem(WISHLIST_KEY);
      if (savedWish) setWishlist(JSON.parse(savedWish));

      const savedViewed = localStorage.getItem(VIEWED_KEY);
      if (savedViewed) setRecentlyViewed(JSON.parse(savedViewed));

      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === "dark") {
        setDarkMode(true);
        document.documentElement.classList.add("dark");
      }

      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === "hi" || savedLang === "en") setLang(savedLang);
    } catch {
      // Ignore storage errors
    }

    // Merge server-synced cart & wishlist only when logged-in hint cookie exists
    if (typeof document !== "undefined" && document.cookie.includes("rk_auth=1")) {
      fetch("/api/account/sync")
        .then((r) => r.json())
        .then((data) => {
          if (data?.authenticated) {
            if (Array.isArray(data.cart) && data.cart.length > 0) {
              setCart((prev) => (prev.length > 0 ? prev : data.cart));
            }
            if (Array.isArray(data.wishlist) && data.wishlist.length > 0) {
              setWishlist((prev) => Array.from(new Set([...prev, ...data.wishlist])));
            }
          }
        })
        .catch(() => {});
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore
    }
    if (typeof document !== "undefined" && document.cookie.includes("rk_auth=1")) {
      fetch("/api/account/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cart }),
      }).catch(() => {});
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore
    }
    if (typeof document !== "undefined" && document.cookie.includes("rk_auth=1")) {
      fetch("/api/account/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishlist }),
      }).catch(() => {});
    }
  }, [wishlist, hydrated]);

  const showToast = (text: string, tone: ToastMessage["tone"] = "success") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const addToCart = (item: CartItem, options?: { openDrawer?: boolean }) => {
    const noteClean = item.customNote?.trim() || undefined;
    setCart((prev) => {
      const idx = prev.findIndex(
        (c) =>
          c.productId === item.productId &&
          c.size === item.size &&
          c.color === item.color &&
          (c.customNote || "") === (noteClean || "")
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(25, next[idx].quantity + item.quantity),
        };
        return next;
      }
      return [...prev, { ...item, customNote: noteClean }];
    });
    if (options?.openDrawer !== false) {
      setCartDrawerOpen(true);
    } else {
      showToast(`Added "${item.title}" to bag`);
    }
  };

  const isSameCartLine = (
    c: CartItem,
    productId: string,
    size: string,
    color: string,
    customNote?: string
  ) =>
    c.productId === productId &&
    c.size === size &&
    c.color === color &&
    (customNote === undefined || (c.customNote || "") === (customNote || ""));

  const updateCartQty = (
    productId: string,
    size: string,
    color: string,
    qty: number,
    customNote?: string
  ) => {
    setCart((prev) => {
      if (qty <= 0) {
        return prev.filter(
          (c) => !isSameCartLine(c, productId, size, color, customNote)
        );
      }
      return prev.map((c) =>
        isSameCartLine(c, productId, size, color, customNote)
          ? { ...c, quantity: Math.min(25, qty) }
          : c
      );
    });
  };

  const updateCartItemNote = (
    productId: string,
    size: string,
    color: string,
    oldNote: string | undefined,
    nextNote: string
  ) => {
    const cleaned = nextNote.trim().slice(0, 120) || undefined;
    setCart((prev) =>
      prev.map((c) =>
        isSameCartLine(c, productId, size, color, oldNote || "")
          ? { ...c, customNote: cleaned }
          : c
      )
    );
  };

  const removeFromCart = (
    productId: string,
    size: string,
    color: string,
    customNote?: string
  ) => {
    setCart((prev) =>
      prev.filter((c) => !isSameCartLine(c, productId, size, color, customNote))
    );
    showToast("Item removed from cart", "info");
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
  };

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(
        exists ? "Removed from wishlist" : "Saved to wishlist",
        exists ? "info" : "success"
      );
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const isWishlisted = (productId: string) => wishlist.includes(productId);

  const recordViewed = (productId: string) => {
    setRecentlyViewed((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(
        0,
        8
      );
      try {
        localStorage.setItem(VIEWED_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      if (next) document.documentElement.classList.add("dark");
      else document.documentElement.classList.remove("dark");
      try {
        localStorage.setItem(THEME_KEY, next ? "dark" : "light");
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const toggleLang = () => {
    setLang((prev) => {
      const next = prev === "en" ? "hi" : "en";
      try {
        localStorage.setItem(LANG_KEY, next);
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        recentlyViewed,
        appliedCoupon,
        darkMode,
        lang,
        settings,
        cartCount,
        cartDrawerOpen,
        openCartDrawer: () => setCartDrawerOpen(true),
        closeCartDrawer: () => setCartDrawerOpen(false),
        addToCart,
        updateCartQty,
        updateCartItemNote,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isWishlisted,
        recordViewed,
        setAppliedCoupon,
        toggleDarkMode,
        toggleLang,
        showToast,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 right-4 z-50 flex flex-col gap-2 sm:bottom-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl px-4 py-2.5 text-sm font-medium shadow-lg ring-1 transition-all ${
              t.tone === "error"
                ? "bg-red-700 text-white ring-red-500"
                : t.tone === "info"
                  ? "bg-ink-900 text-ivory-50 ring-ink-700"
                  : "bg-maroon-700 text-ivory-50 ring-gold-500/40"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}

