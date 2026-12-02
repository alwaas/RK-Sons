"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, Search, SlidersHorizontal, X } from "lucide-react";
import { tUi } from "@/lib/i18n";
import type { Category, Product } from "@/types/store";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

interface CatalogBrowserProps {
  products: Product[];
  categories: Category[];
  initialCategory?: string;
  initialQuery?: string;
  initialSort?: string;
  hideCategoryFilter?: boolean;
}

export function CatalogBrowser({
  products,
  categories,
  initialCategory = "all",
  initialQuery = "",
  initialSort = "featured",
  hideCategoryFilter = false,
}: CatalogBrowserProps) {
  const searchParams = useSearchParams();
  const { lang } = useStore();
  const t = tUi(lang);
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [fabric, setFabric] = useState("all");
  const [priceRange, setPriceRange] = useState<"all" | "under-799" | "800-1199" | "1200-plus">("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState(initialSort);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (hideCategoryFilter) return;
    const urlQ = searchParams.get("q");
    const urlCat = searchParams.get("category");
    const urlSort = searchParams.get("sort");
    if (urlQ !== null) setQuery(urlQ);
    if (urlCat !== null) setCategory(urlCat);
    if (urlSort !== null) setSort(urlSort);
  }, [searchParams, hideCategoryFilter]);

  const fabrics = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.fabric.toLowerCase().includes("cotton")) set.add("Cotton");
      if (p.fabric.toLowerCase().includes("rayon")) set.add("Rayon");
      if (p.fabric.toLowerCase().includes("linen")) set.add("Linen");
      if (p.fabric.toLowerCase().includes("viscose") || p.fabric.toLowerCase().includes("poly"))
        set.add("Suiting / Blend");
    });
    return Array.from(set);
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!hideCategoryFilter && category !== "all" && p.categorySlug !== category) {
        return false;
      }
      if (inStockOnly && p.stock <= 0) return false;
      if (priceRange === "under-799" && p.price >= 800) return false;
      if (priceRange === "800-1199" && (p.price < 800 || p.price > 1199)) return false;
      if (priceRange === "1200-plus" && p.price < 1200) return false;
      if (fabric !== "all") {
        const f = p.fabric.toLowerCase();
        if (fabric === "Suiting / Blend") {
          if (!f.includes("poly") && !f.includes("viscose") && !f.includes("terry")) return false;
        } else if (!f.includes(fabric.toLowerCase())) {
          return false;
        }
      }
      if (q) {
        const hay = `${p.title} ${p.titleHi || ""} ${p.fabric} ${p.categoryName} ${p.sku} ${p.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "price-desc") return b.price - a.price;
      if (sort === "newest")
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sort === "discount") {
        const da = (a.mrp - a.price) / (a.mrp || 1);
        const db = (b.mrp - b.price) / (b.mrp || 1);
        return db - da;
      }
      return Number(b.isFeatured) - Number(a.isFeatured);
    });
  }, [products, category, fabric, priceRange, inStockOnly, query, sort, hideCategoryFilter]);

  const resetFilters = () => {
    setQuery("");
    if (!hideCategoryFilter) setCategory("all");
    setFabric("all");
    setPriceRange("all");
    setInStockOnly(false);
    setSort("featured");
  };

  return (
    <div className="space-y-6">
      {/* Search + Sort Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-ivory-300 bg-white p-3.5 shadow-card sm:flex-row sm:items-center sm:justify-between dark:border-ink-700/60 dark:bg-[#201B18]">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.filterPlaceholder}
            aria-label="Filter products"
            className="h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 pl-10 pr-4 text-base sm:text-sm text-ink-900 focus:border-maroon-600 focus:outline-none dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-sm font-semibold text-ink-900 hover:bg-ivory-200 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
          >
            <SlidersHorizontal className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
            {t.filtersBtn}
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="h-11 min-w-0 flex-1 sm:flex-none rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm font-semibold text-ink-900 focus:border-maroon-600 focus:outline-none dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount">Highest Discount</option>
          </select>
        </div>
      </div>

      {/* Expandable Filter Chips */}
      {filtersOpen && (
        <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18] space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-900 dark:text-ivory-100">
              <Filter className="h-4 w-4 text-maroon-600" /> Refine Selection
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-maroon-600 hover:underline dark:text-gold-300"
            >
              <X className="h-3.5 w-3.5" /> Reset All
            </button>
          </div>

          {!hideCategoryFilter && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
                Category
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCategory("all")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    category === "all"
                      ? "bg-maroon-600 text-white"
                      : "bg-ivory-200 text-ink-700 hover:bg-ivory-300 dark:bg-[#292320] dark:text-ivory-200"
                  }`}
                >
                  All Categories
                </button>
                {categories.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => setCategory(c.slug)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      category === c.slug
                        ? "bg-maroon-600 text-white"
                        : "bg-ivory-200 text-ink-700 hover:bg-ivory-300 dark:bg-[#292320] dark:text-ivory-200"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
                Fabric Type
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setFabric("all")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    fabric === "all"
                      ? "bg-maroon-600 text-white"
                      : "bg-ivory-200 text-ink-700 dark:bg-[#292320] dark:text-ivory-200"
                  }`}
                >
                  All Fabrics
                </button>
                {fabrics.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFabric(f)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      fabric === f
                        ? "bg-maroon-600 text-white"
                        : "bg-ivory-200 text-ink-700 dark:bg-[#292320] dark:text-ivory-200"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-900 dark:text-ivory-100">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="h-4 w-4 accent-maroon-600"
              />
              In Stock Only
            </label>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
              Price Range
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "All Prices"],
                  ["under-799", "Under ₹800"],
                  ["800-1199", "₹800 – ₹1,199"],
                  ["1200-plus", "₹1,200+"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPriceRange(key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    priceRange === key
                      ? "bg-maroon-600 text-white"
                      : "bg-ivory-200 text-ink-700 dark:bg-[#292320] dark:text-ivory-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* One-Tap Quick Filter Strip (Mobile-Friendly) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={resetFilters}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            fabric === "all" && priceRange === "all" && !inStockOnly
              ? "bg-maroon-600 text-white"
              : "border border-ivory-300 bg-white text-ink-700 hover:border-maroon-500 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-200"
          }`}
        >
          {t.allFabrics}
        </button>
        {fabrics.slice(0, 3).map((f) => (
          <button
            key={`quick-${f}`}
            type="button"
            onClick={() => setFabric(fabric === f ? "all" : f)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              fabric === f
                ? "bg-maroon-600 text-white"
                : "border border-ivory-300 bg-white text-ink-700 hover:border-maroon-500 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-200"
            }`}
          >
            {f}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPriceRange(priceRange === "under-799" ? "all" : "under-799")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            priceRange === "under-799"
              ? "bg-maroon-600 text-white"
              : "border border-ivory-300 bg-white text-ink-700 hover:border-maroon-500 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-200"
          }`}
        >
          {t.under800}
        </button>
        <button
          type="button"
          onClick={() => setInStockOnly((v) => !v)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            inStockOnly
              ? "bg-maroon-600 text-white"
              : "border border-ivory-300 bg-white text-ink-700 hover:border-maroon-500 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-200"
          }`}
        >
          {t.inStockOnly}
        </button>
      </div>

      {/* Results Count */}
      <p className="text-sm text-ink-500 dark:text-ink-300">
        {t.showingText} <strong className="text-ink-900 dark:text-ivory-100">{filtered.length}</strong>{" "}
        {filtered.length === 1 ? "product" : "products"}
      </p>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-ivory-300 bg-white p-10 text-center dark:border-ink-700 dark:bg-[#201B18]">
          <p className="font-serif text-xl font-bold text-ink-900 dark:text-ivory-100">
            No matching products found
          </p>
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-300">
            Try clearing filters or searching for &ldquo;cotton&rdquo;, &ldquo;kurta&rdquo;, or &ldquo;bedsheet&rdquo;.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex h-11 items-center rounded-xl bg-maroon-600 px-5 text-sm font-bold text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

