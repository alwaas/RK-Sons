"use client";

import React, { useEffect, useMemo, useState } from "react";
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

type PricePreset = "all" | "under-700" | "700-999" | "1000-1299" | "1300-plus";
type AvailabilityFilter = "all" | "in-stock" | "wholesale-ready";

const COLOR_FAMILIES = [
  { key: "all", label: "All Colours", hex: "" },
  { key: "maroon", label: "Maroon / Wine", hex: "#6B1D2F" },
  { key: "blue", label: "Navy / Blue", hex: "#1E3A5F" },
  { key: "ivory", label: "Ivory / White", hex: "#EFE8DA" },
  { key: "teal", label: "Green / Teal", hex: "#145A5A" },
  { key: "grey", label: "Grey / Black", hex: "#373B42" },
  { key: "gold", label: "Mustard / Khaki", hex: "#C59B27" },
] as const;

function matchesColorFamily(variantName: string, familyKey: string): boolean {
  const n = variantName.toLowerCase();
  switch (familyKey) {
    case "maroon":
      return n.includes("maroon") || n.includes("wine") || n.includes("rose") || n.includes("coral");
    case "blue":
      return n.includes("blue") || n.includes("navy") || n.includes("indigo") || n.includes("peacock") || n.includes("sky");
    case "ivory":
      return n.includes("ivory") || n.includes("white") || n.includes("cream") || n.includes("oatmeal");
    case "teal":
      return n.includes("teal") || n.includes("emerald") || n.includes("mint") || n.includes("sage") || n.includes("olive") || n.includes("green");
    case "grey":
      return n.includes("grey") || n.includes("charcoal") || n.includes("black") || n.includes("slate");
    case "gold":
      return n.includes("mustard") || n.includes("gold") || n.includes("yellow") || n.includes("khaki");
    default:
      return true;
  }
}

export function CatalogBrowser({
  products,
  categories,
  initialCategory = "all",
  initialQuery = "",
  initialSort = "featured",
  hideCategoryFilter = false,
}: CatalogBrowserProps) {
  const { lang } = useStore();
  const t = tUi(lang);

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [fabric, setFabric] = useState("all");
  const [colorFamily, setColorFamily] = useState<string>("all");
  const [priceRange, setPriceRange] = useState<PricePreset>("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [availability, setAvailability] = useState<AvailabilityFilter>("all");
  const PAGE_SIZE = 12;
  const [sort, setSort] = useState(initialSort);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setQuery(initialQuery);
    if (!hideCategoryFilter) setCategory(initialCategory);
    setSort(initialSort);
    setVisibleCount(PAGE_SIZE);
  }, [initialQuery, initialCategory, initialSort, hideCategoryFilter]);

  const fabrics = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      const f = p.fabric.toLowerCase();
      if (f.includes("cambric") || f.includes("mulmul") || f.includes("cotton")) set.add("Cotton");
      if (f.includes("rayon") || f.includes("viscose")) set.add("Rayon");
      if (f.includes("linen")) set.add("Linen");
      if (f.includes("poly") || f.includes("worsted") || f.includes("terry")) set.add("Suiting / Terry");
    });
    return Array.from(set);
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minVal = minPrice !== "" && Number.isFinite(Number(minPrice)) ? Number(minPrice) : null;
    const maxVal = maxPrice !== "" && Number.isFinite(Number(maxPrice)) ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      if (!hideCategoryFilter && category !== "all" && p.categorySlug !== category) {
        return false;
      }
      if (availability === "in-stock" && p.stock <= 0) return false;
      if (availability === "wholesale-ready" && (p.stock < 8 || !p.isActive)) return false;

      if (priceRange === "under-700" && p.price >= 700) return false;
      if (priceRange === "700-999" && (p.price < 700 || p.price > 999)) return false;
      if (priceRange === "1000-1299" && (p.price < 1000 || p.price > 1299)) return false;
      if (priceRange === "1300-plus" && p.price < 1300) return false;
      if (minVal !== null && p.price < minVal) return false;
      if (maxVal !== null && p.price > maxVal) return false;

      if (fabric !== "all") {
        const f = p.fabric.toLowerCase();
        if (fabric === "Suiting / Terry") {
          if (!f.includes("poly") && !f.includes("worsted") && !f.includes("terry")) return false;
        } else if (!f.includes(fabric.toLowerCase())) {
          return false;
        }
      }

      if (colorFamily !== "all") {
        const hasMatch = p.variants.some((v) => matchesColorFamily(v.colorName, colorFamily));
        if (!hasMatch) return false;
      }

      if (q) {
        const variantColors = p.variants.map((v) => v.colorName).join(" ");
        const hay = `${p.title} ${p.titleHi || ""} ${p.fabric} ${p.fabricDetails || ""} ${p.categoryName} ${p.sku} ${variantColors} ${p.tags.join(" ")}`.toLowerCase();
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
  }, [
    products,
    category,
    fabric,
    colorFamily,
    priceRange,
    minPrice,
    maxPrice,
    availability,
    query,
    sort,
    hideCategoryFilter,
  ]);

  const activeFilterCount =
    (category !== "all" && !hideCategoryFilter ? 1 : 0) +
    (fabric !== "all" ? 1 : 0) +
    (colorFamily !== "all" ? 1 : 0) +
    (priceRange !== "all" || minPrice !== "" || maxPrice !== "" ? 1 : 0) +
    (availability !== "all" ? 1 : 0);

  const resetFilters = () => {
    setQuery("");
    if (!hideCategoryFilter) setCategory("all");
    setFabric("all");
    setColorFamily("all");
    setPriceRange("all");
    setMinPrice("");
    setMaxPrice("");
    setAvailability("all");
    setSort("featured");
    setVisibleCount(PAGE_SIZE);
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
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-maroon-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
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

      {/* Expandable Filter Panel (Category, Fabric, Colour Swatches, Price Range, Availability) */}
      {filtersOpen && (
        <div className="space-y-5 rounded-2xl border border-ivory-300 bg-white p-4 sm:p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
          <div className="flex items-center justify-between border-b border-ivory-200 pb-3 dark:border-ink-700">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-900 dark:text-ivory-100">
              <Filter className="h-4 w-4 text-maroon-600" /> Refine Selection
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-maroon-600 hover:underline dark:text-gold-300"
            >
              <X className="h-3.5 w-3.5" /> Reset All Filters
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

          {/* Colour Swatches */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
              Colour Shade
            </p>
            <div className="flex flex-wrap gap-2">
              {COLOR_FAMILIES.map((cf) => (
                <button
                  key={cf.key}
                  type="button"
                  onClick={() => setColorFamily(cf.key)}
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    colorFamily === cf.key
                      ? "bg-maroon-600 text-white"
                      : "border border-ivory-300 bg-ivory-100 text-ink-800 hover:border-maroon-500 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-200"
                  }`}
                >
                  {cf.hex && (
                    <span
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: cf.hex }}
                    />
                  )}
                  {cf.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Fabric Type */}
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

            {/* Availability */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
                Availability
              </p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["all", "All Items"],
                    ["in-stock", "Ready In Stock"],
                    ["wholesale-ready", "Bulk Ready (8+ Mtr)"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setAvailability(k)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      availability === k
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

          {/* Price Slabs + Min/Max Custom Range */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
              Price Range (₹)
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ["all", "All Prices"],
                  ["under-700", "Under ₹700"],
                  ["700-999", "₹700 – ₹999"],
                  ["1000-1299", "₹1,000 – ₹1,299"],
                  ["1300-plus", "₹1,300+"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPriceRange(key);
                    setMinPrice("");
                    setMaxPrice("");
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    priceRange === key && !minPrice && !maxPrice
                      ? "bg-maroon-600 text-white"
                      : "bg-ivory-200 text-ink-700 dark:bg-[#292320] dark:text-ivory-200"
                  }`}
                >
                  {label}
                </button>
              ))}
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPriceRange("all");
                  }}
                  placeholder="Min ₹"
                  aria-label="Minimum price"
                  className="h-9 w-24 rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
                />
                <span className="text-xs text-ink-400">–</span>
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPriceRange("all");
                  }}
                  placeholder="Max ₹"
                  aria-label="Maximum price"
                  className="h-9 w-24 rounded-xl border border-ivory-300 bg-ivory-50 px-2.5 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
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
            activeFilterCount === 0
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
          onClick={() => setPriceRange(priceRange === "under-700" ? "all" : "under-700")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            priceRange === "under-700"
              ? "bg-maroon-600 text-white"
              : "border border-ivory-300 bg-white text-ink-700 hover:border-maroon-500 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-200"
          }`}
        >
          {lang === "hi" ? "₹700 से कम" : "Under ₹700"}
        </button>
        <button
          type="button"
          onClick={() =>
            setAvailability(availability === "in-stock" ? "all" : "in-stock")
          }
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            availability === "in-stock"
              ? "bg-maroon-600 text-white"
              : "border border-ivory-300 bg-white text-ink-700 hover:border-maroon-500 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-200"
          }`}
        >
          {t.inStockOnly}
        </button>
      </div>

      {/* Results Count */}
      <p className="text-sm text-ink-500 dark:text-ink-300">
        {t.showingText}{" "}
        <strong className="text-ink-900 dark:text-ivory-100">
          {Math.min(visibleCount, filtered.length)}
        </strong>{" "}
        of <strong className="text-ink-900 dark:text-ivory-100">{filtered.length}</strong>{" "}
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
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filtered.slice(0, visibleCount).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          {visibleCount < filtered.length && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex h-11 items-center rounded-xl border border-maroon-600/30 bg-white px-6 text-sm font-bold text-maroon-700 shadow-card transition hover:bg-maroon-50 dark:border-gold-500/40 dark:bg-[#201B18] dark:text-gold-300"
              >
                Load More Products ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
