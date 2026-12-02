import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { calculateCouponDiscount } from "@/lib/pricing";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function GET() {
  const coupons = (await db.getCoupons()).filter(
    (c) =>
      c.isActive &&
      (!c.expiresAt || new Date(c.expiresAt).getTime() >= Date.now())
  );
  return NextResponse.json({
    coupons: coupons.map((c) => ({
      code: c.code,
      description: c.description,
      minOrderAmount: c.minOrderAmount,
      discountType: c.discountType,
      discountValue: c.discountValue,
    })),
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`coupon-validate:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { valid: false, reason: `Too many coupon checks. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const code = String(body.code || "").trim().toUpperCase();
    const subtotal = Number(body.subtotal || 0);

    if (!code) {
      return NextResponse.json(
        { valid: false, reason: "Please enter a coupon code." },
        { status: 400 }
      );
    }

    const coupon = await db.getCouponByCode(code);
    const result = calculateCouponDiscount(subtotal, coupon);

    if (!result.valid || !coupon) {
      return NextResponse.json(
        { valid: false, reason: result.reason || "Invalid coupon code." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      discount: result.discount,
      coupon,
    });
  } catch {
    return NextResponse.json(
      { valid: false, reason: "Invalid request payload" },
      { status: 400 }
    );
  }
}
