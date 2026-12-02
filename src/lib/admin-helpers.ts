import type { Product, ProductVariant } from "@/types/store";

export interface AdminProductFormValues {
  title: string;
  sku: string;
  categorySlug: string;
  price: string | number;
  mrp: string | number;
  fabric: string;
  fabricDetails?: string;
  careInstructions?: string;
  shortDescription: string;
  description: string;
  imagesText: string;
  sizesText: string;
  sizeChartType: NonNullable<Product["sizeChartType"]>;
  primaryColor: string;
  primaryColorHex: string;
  extraVariants: ProductVariant[];
  stock: string | number;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isActive: boolean;
  wholesaleMoqMeters: string | number;
  wholesaleRatePerMeter?: string | number;
}

export function buildAdminProductPayload(form: AdminProductFormValues) {
  const price = Math.max(1, Math.round(Number(form.price) || 1));
  const rawMrp = Math.round(Number(form.mrp) || price);
  const mrp = Math.max(price, rawMrp);
  const stock = Math.max(0, Math.round(Number(form.stock) || 0));
  const moqRaw = Number(form.wholesaleMoqMeters);
  const wholesaleMoqMeters = Number.isFinite(moqRaw)
    ? Math.max(8, Math.min(50, Math.round(moqRaw)))
    : 8;

  const rateRaw =
    form.wholesaleRatePerMeter !== undefined && String(form.wholesaleRatePerMeter).trim() !== ""
      ? Number(form.wholesaleRatePerMeter)
      : undefined;
  const wholesaleRatePerMeter =
    rateRaw !== undefined && Number.isFinite(rateRaw) && rateRaw > 0
      ? Math.round(rateRaw)
      : undefined;

  const images = form.imagesText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const sizes = form.sizesText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    title: form.title.trim(),
    sku: form.sku.trim(),
    categorySlug: form.categorySlug,
    price,
    mrp,
    fabric: form.fabric.trim(),
    fabricDetails: (form.fabricDetails || "").trim(),
    careInstructions: (form.careInstructions || "").trim(),
    shortDescription: (form.shortDescription || form.title).trim(),
    description: (form.description || form.shortDescription || form.title).trim(),
    images: images.length > 0 ? images : ["/images/products/cotton-suit-jaipur.jpg"],
    sizes: sizes.length > 0 ? sizes : ["Standard"],
    sizeChartType: form.sizeChartType,
    variants: [
      {
        colorName: form.primaryColor.trim() || "Default",
        colorHex: form.primaryColorHex.trim() || "#6B1D2F",
        skuSuffix: "STD",
        stock,
      },
      ...form.extraVariants,
    ],
    stock,
    tags: [form.categorySlug, form.fabric.trim().toLowerCase()].filter(Boolean),
    isFeatured: form.isFeatured,
    isNewArrival: form.isNewArrival,
    isBestSeller: form.isBestSeller,
    isActive: form.isActive,
    wholesaleMoqMeters,
    wholesaleRatePerMeter,
  };
}

export function normalizeCodPincodes(raw: string): string[] {
  const seen = new Set<string>();
  const pins: string[] = [];
  for (const part of raw.split(/[\s,;]+/)) {
    const clean = part.trim();
    if (/^[1-9]\d{5}$/.test(clean) && !seen.has(clean)) {
      seen.add(clean);
      pins.push(clean);
    }
  }
  return pins;
}

export function formatDbWriteError(
  err: unknown,
  fallback = "Operation failed"
): { message: string; status: number } {
  const raw = err instanceof Error ? err.message : String(err || "");
  if (/permission denied|42501/i.test(raw)) {
    return {
      message:
        "Supabase table permission denied (42501). Run the GRANT SQL from supabase/schema.sql in Supabase SQL Editor.",
      status: 500,
    };
  }
  if (/duplicate key|unique constraint|23505/i.test(raw)) {
    return {
      message: "A record with this unique identifier (slug, SKU, or code) already exists.",
      status: 400,
    };
  }
  if (/foreign key|23503/i.test(raw)) {
    return {
      message: "Referenced category or related record was not found.",
      status: 400,
    };
  }
  if (/check constraint|23514/i.test(raw)) {
    return {
      message: "Provided values violate a database range or allowed value check.",
      status: 400,
    };
  }
  return { message: fallback, status: 500 };
}
