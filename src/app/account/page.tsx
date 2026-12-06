"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Heart, LogOut, MapPin, Package, Pencil, Plus, Shield, Star, Trash2, User } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";
import { INDIAN_STATES } from "@/lib/constants";
import { resolveIndianPincodeMeta } from "@/lib/pricing";
import type { Product, SavedAddress } from "@/types/store";

interface AccountUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  businessName?: string;
  gstin?: string;
  role: "customer" | "admin";
  addresses: SavedAddress[];
}

export default function AccountPage() {
  const router = useRouter();
  const { wishlist, showToast } = useStore();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profName, setProfName] = useState("");
  const [profPhone, setProfPhone] = useState("");
  const [profBusiness, setProfBusiness] = useState("");
  const [profGstin, setProfGstin] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrCity, setAddrCity] = useState("Tanda");
  const [addrState, setAddrState] = useState("Uttar Pradesh");
  const [addrPin, setAddrPin] = useState("224190");
  const [savingAddr, setSavingAddr] = useState(false);

  const loadAccount = () => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/products").then((r) => r.json()),
    ])
      .then(([meData, prodData]) => {
        const u = meData?.user || null;
        setUser(u);
        if (u) {
          setProfName(u.fullName || "");
          setProfPhone(u.phone || "");
          setProfBusiness(u.businessName || "");
          setProfGstin(u.gstin || "");
        }
        if (Array.isArray(prodData?.products)) setProducts(prodData.products);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAccount();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    const toastId = showToast("Updating profile...", "pending");
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profName,
          phone: profPhone,
          businessName: profBusiness,
          gstin: profGstin,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.user) {
        setUser(data.user);
        setEditingProfile(false);
        showToast("Profile & GSTIN saved", "success", { id: toastId });
      } else {
        showToast(data.error || "Unable to update profile", "error", { id: toastId });
      }
    } catch {
      showToast("Network error updating profile", "error", { id: toastId });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    const res = await fetch("/api/account/addresses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data.addresses)) {
      setUser((prev) => (prev ? { ...prev, addresses: data.addresses } : prev));
      showToast("Default delivery address updated");
    } else {
      showToast(data.error || "Unable to set default address", "error");
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingAddr(true);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: addrLabel || "Home",
          fullName: user.fullName,
          phone: user.phone,
          email: user.email,
          line1: addrLine1,
          city: addrCity,
          state: addrState,
          pincode: addrPin,
          isDefault: user.addresses.length === 0,
        }),
      });
      const data = await res.json();
      if (res.ok && data.address) {
        setUser((prev) =>
          prev
            ? { ...prev, addresses: [...prev.addresses, data.address] }
            : prev
        );
        setAddrLine1("");
        setShowAddrForm(false);
        showToast("Address saved to your account");
      } else {
        showToast(data.error || "Unable to save address", "error");
      }
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const res = await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setUser((prev) =>
        prev
          ? { ...prev, addresses: prev.addresses.filter((a) => a.id !== id) }
          : prev
      );
      showToast("Address removed", "info");
    }
  };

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
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 font-serif text-xl font-bold">
                <User className="h-5 w-5 text-maroon-600" /> Profile &amp; B2B Details
              </h2>
              <button
                type="button"
                onClick={() => setEditingProfile((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-ivory-300 px-3 py-1.5 text-xs font-bold text-maroon-700 hover:bg-ivory-100 dark:border-ink-700 dark:text-gold-300"
              >
                <Pencil className="h-3.5 w-3.5" /> {editingProfile ? "Cancel" : "Edit"}
              </button>
            </div>

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-2.5 text-xs">
                <div>
                  <label className="block font-bold">Full Name *</label>
                  <input
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
                  />
                </div>
                <div>
                  <label className="block font-bold">10-Digit Mobile *</label>
                  <input
                    required
                    type="tel"
                    maxLength={10}
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value.replace(/\D/g, ""))}
                    className="mt-1 h-9 w-full rounded-lg border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
                  />
                </div>
                <div>
                  <label className="block font-bold">Business / Boutique Name (Optional)</label>
                  <input
                    value={profBusiness}
                    onChange={(e) => setProfBusiness(e.target.value)}
                    placeholder="e.g. Tanda Cloth House"
                    className="mt-1 h-9 w-full rounded-lg border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
                  />
                </div>
                <div>
                  <label className="block font-bold">GSTIN (Optional • 15 chars)</label>
                  <input
                    maxLength={15}
                    value={profGstin}
                    onChange={(e) => setProfGstin(e.target.value.toUpperCase())}
                    placeholder="e.g. 09AAACH7409R1ZZ"
                    className="mt-1 h-9 w-full rounded-lg border border-ivory-300 bg-ivory-50 px-3 font-mono text-sm uppercase dark:border-ink-700 dark:bg-[#292320]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="h-9 w-full rounded-lg bg-maroon-600 font-bold text-white hover:bg-maroon-700"
                >
                  {savingProfile ? "Saving..." : "Save Profile & GSTIN"}
                </button>
              </form>
            ) : (
              <dl className="mt-4 space-y-2 text-sm">
                <div><dt className="text-xs text-ink-500">Full Name</dt><dd className="font-semibold">{user.fullName}</dd></div>
                <div><dt className="text-xs text-ink-500">Email</dt><dd className="font-semibold">{user.email}</dd></div>
                <div><dt className="text-xs text-ink-500">Mobile</dt><dd className="font-semibold">+91 {user.phone}</dd></div>
                {user.businessName && (
                  <div>
                    <dt className="inline-flex items-center gap-1 text-xs text-ink-500">
                      <Building2 className="h-3 w-3" /> Business / Firm
                    </dt>
                    <dd className="font-semibold">{user.businessName}</dd>
                  </div>
                )}
                {user.gstin && (
                  <div>
                    <dt className="text-xs text-ink-500">GSTIN</dt>
                    <dd className="font-mono text-xs font-bold text-maroon-700 dark:text-gold-300">
                      {user.gstin}
                    </dd>
                  </div>
                )}
              </dl>
            )}
            <Link
              href="/orders"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-maroon-600 hover:underline dark:text-gold-300"
            >
              <Package className="h-4 w-4" /> View My Orders →
            </Link>
          </div>

          <div className="rounded-3xl border border-ivory-300 bg-white p-6 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 font-serif text-xl font-bold">
                <MapPin className="h-5 w-5 text-maroon-600" /> Saved Addresses
              </h2>
              <button
                type="button"
                onClick={() => setShowAddrForm((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-ivory-300 px-3 py-1.5 text-xs font-bold text-maroon-700 hover:bg-ivory-100 dark:border-ink-700 dark:text-gold-300"
              >
                <Plus className="h-3.5 w-3.5" /> {showAddrForm ? "Cancel" : "Add New"}
              </button>
            </div>

            {showAddrForm && (
              <form
                onSubmit={handleAddAddress}
                className="mt-4 grid gap-2.5 rounded-2xl border border-ivory-200 bg-ivory-50 p-3.5 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (Home / Shop)"
                    className="h-9 rounded-lg border border-ivory-300 bg-white px-2.5 dark:border-ink-700 dark:bg-[#201B18]"
                  />
                  <input
                    required
                    maxLength={6}
                    value={addrPin}
                    onChange={(e) => {
                      const p = e.target.value.replace(/\D/g, "");
                      setAddrPin(p);
                      if (p.length === 6) {
                        const meta = resolveIndianPincodeMeta(p);
                        if (meta?.state) setAddrState(meta.state);
                        if (meta?.city) setAddrCity(meta.city);
                      }
                    }}
                    placeholder="6-digit PIN"
                    className="h-9 rounded-lg border border-ivory-300 bg-white px-2.5 font-mono dark:border-ink-700 dark:bg-[#201B18]"
                  />
                </div>
                <input
                  required
                  value={addrLine1}
                  onChange={(e) => setAddrLine1(e.target.value)}
                  placeholder="House / Shop No., Street / Mohalla"
                  className="h-9 rounded-lg border border-ivory-300 bg-white px-2.5 dark:border-ink-700 dark:bg-[#201B18]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City / Town"
                    className="h-9 rounded-lg border border-ivory-300 bg-white px-2.5 dark:border-ink-700 dark:bg-[#201B18]"
                  />
                  <select
                    value={addrState}
                    onChange={(e) => setAddrState(e.target.value)}
                    className="h-9 rounded-lg border border-ivory-300 bg-white px-2 dark:border-ink-700 dark:bg-[#201B18]"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={savingAddr}
                  className="h-9 rounded-lg bg-maroon-600 font-bold text-white hover:bg-maroon-700"
                >
                  {savingAddr ? "Saving..." : "Save Address"}
                </button>
              </form>
            )}

            {user.addresses.length === 0 ? (
              <p className="mt-4 text-sm text-ink-500">
                No saved addresses yet. Add one above or place an order at checkout.
              </p>
            ) : (
              <ul className="mt-4 space-y-3 text-sm">
                {user.addresses.map((addr) => (
                  <li
                    key={addr.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-ivory-200 bg-ivory-50 p-3 dark:border-ink-700 dark:bg-[#292320]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold">{addr.label} — {addr.fullName}</p>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-gold-500/20 px-2 py-0.5 text-[10px] font-bold text-maroon-700 dark:text-gold-300">
                            <Star className="h-2.5 w-2.5 fill-current" /> Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-ink-600 dark:text-ink-300">
                        {addr.line1}, {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleSetDefaultAddress(addr.id)}
                          className="rounded-lg border border-ivory-300 px-2 py-1 text-[11px] font-bold text-maroon-700 hover:bg-ivory-100 dark:border-ink-700 dark:text-gold-300"
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        aria-label={`Delete ${addr.label} address`}
                        className="rounded-lg p-1.5 text-ink-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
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
