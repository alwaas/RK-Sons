import crypto from "node:crypto";
import { NextResponse } from "next/server";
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
    const saved = await db.upsertCoupon({
      id: body.id || `cpn-${crypto.randomUUID().slice(0, 6)}`,
      code,
      description: sanitizeText(String(body.description || ""), 160),
      discountType: body.discountType === "percentage" ? "percentage" : "flat",
      discountValue: Math.max(1, Number(body.discountValue || 10)),
      minOrderAmount: Math.max(0, Number(body.minOrderAmount || 0)),
      maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : undefined,
      isActive: body.isActive !== false,
    });
    return NextResponse.json({ coupon: saved });
  } catch {
    return NextResponse.json({ error: "Failed to save coupon" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await db.deleteCoupon(id);
  return NextResponse.json({ ok: true });
}
