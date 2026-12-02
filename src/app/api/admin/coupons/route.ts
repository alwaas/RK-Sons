import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { getCurrentSession, sanitizeText } from "@/lib/security";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const code = sanitizeText(String(body.code || ""), 25).toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Coupon code required" }, { status: 400 });
    }
    const discountType = body.discountType === "percentage" ? "percentage" : "flat";
    const rawVal = Number(body.discountValue);
    const rawMin = Number(body.minOrderAmount);
    const rawMax = body.maxDiscount !== undefined && body.maxDiscount !== "" ? Number(body.maxDiscount) : undefined;
    const discountValue = Number.isFinite(rawVal)
      ? discountType === "percentage"
        ? Math.min(90, Math.max(1, Math.round(rawVal)))
        : Math.min(50000, Math.max(1, Math.round(rawVal)))
      : 10;

    const saved = await db.upsertCoupon({
      id: body.id ? sanitizeText(String(body.id), 40) : `cpn-${crypto.randomUUID().slice(0, 6)}`,
      code,
      description: sanitizeText(String(body.description || ""), 160),
      discountType,
      discountValue,
      minOrderAmount: Number.isFinite(rawMin) ? Math.max(0, Math.round(rawMin)) : 0,
      maxDiscount:
        rawMax !== undefined && Number.isFinite(rawMax) && rawMax > 0
          ? Math.round(rawMax)
          : undefined,
      isActive: body.isActive !== false,
    });
    return NextResponse.json({ coupon: saved });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to save coupon");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await db.deleteCoupon(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to delete coupon");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
