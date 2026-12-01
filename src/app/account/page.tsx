"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, LogOut, MapPin, Package, Shield, User } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";
import type { Product, SavedAddress } from "@/types/store";

interface AccountUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: "customer" | "admin";
  addresses: SavedAddress[];
}

export default function AccountPage() {
  const router = useRouter();
  const { wishlist, showToast } = useStore();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/products").then((r) => r.json()),
    ])
      .then(([meData, prodData]) => {
        setUser(meData?.user || null);
        if (Array.isArray(prodData?.products)) setProducts(prodData.products);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    showToast("Signed out");
    router.refresh();
  };

  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
            My Account
          </h1>
          <p className="text-sm text-ink-600 dark:text-ink-300">
            Manage your profile, saved addresses, orders, and wishlist.
          </p>
        </div>

        {user ? (
          <div className="flex items-center gap-3">
            {user.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gold-500 px-4 text-xs font-bold text-ink-900"
              >
                <Shield className="h-4 w-4" /> Open Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ivory-300 px-4 text-xs font-bold text-ink-800 hover:bg-ivory-200 dark:border-ink-700 dark:text-ivory-100"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        ) : (
          !loading && (
            <Link
              href="/login"
              className="inline-flex h-11 items-center rounded-xl bg-maroon-600 px-6 text-sm font-bold text-white"
            >
              Sign In / Create Account →
            </Link>
          )
        )}
      </div>

      {user && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-ivory-300 bg-white p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <h2 className="inline-flex items-center gap-2 font-serif text-xl font-bold">
              <User className="h-5 w-5 text-maroon-600" /> Profile Details
            </h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div><dt className="text-xs text-ink-500">Full Name</dt><dd className="font-semibold">{user.fullName}</dd></div>
              <div><dt className="text-xs text-ink-500">Email</dt><dd className="font-semibold">{user.email}</dd></div>
              <div><dt className="text-xs text-ink-500">Mobile</dt><dd className="font-semibold">+91 {user.phone}</dd></div>
            </dl>
            <Link
              href="/orders"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-maroon-600 hover:underline dark:text-gold-300"
            >
              <Package className="h-4 w-4" /> View My Orders →
            </Link>
          </div>

          <div className="rounded-3xl border border-ivory-300 bg-white p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <h2 className="inline-flex items-center gap-2 font-serif text-xl font-bold">
              <MapPin className="h-5 w-5 text-maroon-600" /> Saved Addresses
            </h2>
            {user.addresses.length === 0 ? (
              <p className="mt-4 text-sm text-ink-500">
                No saved addresses yet. Addresses entered during checkout appear here.
              </p>
            ) : (
              <ul className="mt-4 space-y-3 text-sm">
                {user.addresses.map((addr) => (
                  <li
                    key={addr.id}
                    className="rounded-xl border border-ivory-200 bg-ivory-50 p-3 dark:border-ink-700 dark:bg-[#292320]"
                  >
                    <p className="font-bold">{addr.label} — {addr.fullName}</p>
                    <p className="text-xs text-ink-600 dark:text-ink-300">
                      {addr.line1}, {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Wishlist Section */}
      <section id="wishlist" className="space-y-4">
        <h2 className="inline-flex items-center gap-2 font-serif text-2xl font-bold text-ink-900 dark:text-ivory-50">
          <Heart className="h-5 w-5 text-maroon-600" /> Saved Wishlist ({wishlistedProducts.length})
        </h2>
        {wishlistedProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-ivory-300 bg-white p-6 text-sm text-ink-500 dark:border-ink-700 dark:bg-[#201B18]">
            You haven&apos;t saved any items to your wishlist yet. Tap the heart icon on any product to save it here.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {wishlistedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
