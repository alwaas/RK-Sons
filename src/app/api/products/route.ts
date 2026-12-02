import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { getCurrentSession, sanitizeSlug, sanitizeText } from "@/lib/security";
import { productInputSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const categorySlug = searchParams.get("category") || undefined;
  const search = searchParams.get("q") || undefined;
  const products = await db.getProducts({ categorySlug, search });
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = productInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const saved = await db.upsertProduct({
      title: sanitizeText(d.title, 150),
      titleHi: d.titleHi ? sanitizeText(d.titleHi, 150) : undefined,
      slug: sanitizeSlug(d.slug || d.title),
      sku: sanitizeText(d.sku, 50).toUpperCase(),
      categorySlug: d.categorySlug,
      price: d.price,
      mrp: Math.max(d.price, d.mrp),
      fabric: sanitizeText(d.fabric, 80),
      fabricDetails: sanitizeText(d.fabricDetails || "", 400),
      careInstructions: sanitizeText(d.careInstructions || "", 300),
      shortDescription: sanitizeText(d.shortDescription, 260),
      description: sanitizeText(d.description, 2500),
      images: d.images,
      sizes: d.sizes,
      sizeChartType: d.sizeChartType || "none",
      variants: d.variants,
      stock: d.stock,
      tags: d.tags,
      isFeatured: d.isFeatured,
      isNewArrival: d.isNewArrival,
      isBestSeller: d.isBestSeller,
      isActive: d.isActive,
      deliveryDaysMin: 3,
      deliveryDaysMax: 6,
      wholesaleMoqMeters: d.wholesaleMoqMeters ?? 8,
      wholesaleRatePerMeter: d.wholesaleRatePerMeter,
    });

    revalidateStorefront(saved.slug);
    return NextResponse.json({ product: saved }, { status: 201 });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to save product");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
