import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { getCurrentSession, sanitizeSlug, sanitizeText } from "@/lib/security";
import { productInputSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const existing = await db.getProductById(id);
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const body = await request.json();
    const sanitizedBody = {
      ...body,
      titleHi: body.titleHi ?? undefined,
      wholesaleRatePerMeter:
        body.wholesaleRatePerMeter === null || body.wholesaleRatePerMeter === ""
          ? undefined
          : body.wholesaleRatePerMeter,
    };
    const merged = { ...existing, ...sanitizedBody };
    const parsed = productInputSchema.safeParse(merged);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await db.upsertProduct({
      id: existing.id,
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
      deliveryDaysMin: existing.deliveryDaysMin,
      deliveryDaysMax: existing.deliveryDaysMax,
      wholesaleMoqMeters: d.wholesaleMoqMeters ?? existing.wholesaleMoqMeters ?? 8,
      wholesaleRatePerMeter: d.wholesaleRatePerMeter,
    });

    revalidateStorefront(updated.slug);
    return NextResponse.json({ product: updated });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to update product");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const hardDelete = searchParams.get("hard") === "true";

    const ok = await db.deleteOrArchiveProduct(id, !hardDelete);
    if (!ok) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to remove product" }, { status: 500 });
  }
}
