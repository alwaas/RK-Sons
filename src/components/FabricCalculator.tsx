"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, Ruler } from "lucide-react";

const GARMENT_CUTS = [
  {
    id: "suit",
    label: "Women's Unstitched 3-Pc Suit (Top + Bottom + Dupatta)",
    metersPerUnit: 7.25,
    note: "2.50m Kurti + 2.50m Salwar/Palazzo + 2.25m Dupatta",
  },
  {
    id: "kurta",
    label: "Men's Kurta-Pajama Set",
    metersPerUnit: 4.5,
    note: "2.75m Kurta + 1.75m Pajama cloth",
  },
  {
    id: "shirt",
    label: "Men's Shirt (Full Sleeve)",
    metersPerUnit: 2.25,
    note: "2.25m standard cut (2.50m for XL/XXL)",
  },
  {
    id: "pant",
    label: "Men's Formal Trouser (Bada Panna 58\")",
    metersPerUnit: 1.3,
    note: "1.30m wide-width suiting cut",
  },
] as const;

export function FabricCalculator() {
  const [garmentId, setGarmentId] =
    useState<(typeof GARMENT_CUTS)[number]["id"]>("suit");
  const [count, setCount] = useState(2);

  const selected = useMemo(
    () => GARMENT_CUTS.find((g) => g.id === garmentId) || GARMENT_CUTS[0],
    [garmentId]
  );

  const totalMeters = Math.round(selected.metersPerUnit * Math.max(1, count) * 100) / 100;
  const qualifiesWholesale = totalMeters >= 8;

  return (
    <section className="rounded-3xl border border-ivory-300 bg-white p-6 shadow-card sm:p-8 dark:border-ink-700/60 dark:bg-[#201B18]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
            <Calculator className="h-3.5 w-3.5" /> Interactive Tailor &amp; Bulk Tool
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-ink-900 dark:text-ivory-50">
            Cloth Cut &amp; Metre Calculator
          </h2>
        </div>
        <span className="rounded-full bg-ivory-100 px-3 py-1 text-xs font-semibold text-ink-700 dark:bg-[#292320] dark:text-ivory-200">
          8 Mtr+ Qualifies for Wholesale
        </span>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
            Select Garment / Fabric Type
          </label>
          <select
            value={garmentId}
            onChange={(e) =>
              setGarmentId(e.target.value as (typeof GARMENT_CUTS)[number]["id"])
            }
            className="mt-1.5 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm font-medium dark:border-ink-700 dark:bg-[#292320]"
          >
            {GARMENT_CUTS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label} ({g.metersPerUnit} Mtr each)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-ink-700 dark:text-ivory-200">
            Number of Sets / Persons
          </label>
          <input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
            className="mt-1.5 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm font-bold dark:border-ink-700 dark:bg-[#292320]"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ivory-200 bg-ivory-50 p-4 dark:border-ink-700 dark:bg-[#292320]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-900 dark:text-ivory-100">
            <Ruler className="h-4 w-4 text-maroon-600 dark:text-gold-300" />
            Recommended Fabric: <span className="text-maroon-700 dark:text-gold-300">{totalMeters} Metres</span>
          </p>
          <p className="mt-0.5 text-xs text-ink-600 dark:text-ink-300">
            {selected.note}
          </p>
        </div>

        {qualifiesWholesale ? (
          <Link
            href="/wholesale"
            className="inline-flex h-10 items-center rounded-xl bg-maroon-600 px-4 text-xs font-bold text-white hover:bg-maroon-700"
          >
            Eligible for Wholesale Rate (15–25% Off) →
          </Link>
        ) : (
          <span className="text-xs font-semibold text-ink-500">
            Retail order • Add {Math.ceil(8 - totalMeters)}m more for Wholesale slab
          </span>
        )}
      </div>
    </section>
  );
}

