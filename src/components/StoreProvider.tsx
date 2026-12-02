"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import type { CartItem, Coupon, StoreSettings } from "@/types/store";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import {
  getDefaultToastDuration,
  removeToastById,
  type ShowToastOptions,
  type ToastMessage,
  type ToastTone,
  upsertToastList,
} from "@/lib/toast";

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
  showToast: (text: string, tone?: ToastTone, options?: ShowToastOptions) => string;
  dismissToast: (id: string) => void;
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
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const settings = initialSettings || DEFAULT_STORE_SETTINGS;

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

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

  const dismissToast = useCallback((id: string) => {
    const existingTimer = toastTimersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => removeToastById(prev, id));
  }, []);

  const showToast = useCallback(
    (text: string, tone: ToastTone = "success", options?: ShowToastOptions): string => {
      const id = options?.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const existingTimer = toastTimersRef.current.get(id);
      if (existingTimer) {
        clearTimeout(existingTimer);
        toastTimersRef.current.delete(id);
      }

      setToasts((prev) => upsertToastList(prev, { id, text, tone }));

      const duration = options?.durationMs ?? getDefaultToastDuration(tone);
      if (duration > 0) {
        const timer = setTimeout(() => {
          toastTimersRef.current.delete(id);
          setToasts((prev) => removeToastById(prev, id));
        }, duration);
        toastTimersRef.current.set(id, timer);
      }

      return id;
    },
    []
  );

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
        dismissToast,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 left-4 right-4 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:left-auto sm:right-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-xl ring-1 transition-all ${
              t.tone === "error"
                ? "bg-red-700 text-white ring-red-400/60"
                : t.tone === "pending"
                  ? "bg-amber-950 text-amber-50 ring-gold-400/50"
                  : t.tone === "info"
                    ? "bg-ink-900 text-ivory-50 ring-ink-700"
                    : "bg-emerald-800 text-white ring-emerald-400/50"
            }`}
          >
            {t.tone === "pending" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-gold-300" />
            ) : t.tone === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-200" />
            ) : t.tone === "info" ? (
              <Info className="h-4 w-4 shrink-0 text-gold-300" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-200" />
            )}
            <span className="min-w-0 flex-1 break-words leading-snug">{t.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-lg p-1 text-white/75 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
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

