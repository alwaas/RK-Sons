import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIp, sanitizeText } from "@/lib/security";
import { stockNotifySchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`stock-notify:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = stockNotifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contact details" },
        { status: 400 }
      );
    }

    const { productId, color, contact } = parsed.data;
    const product = await db.getProductById(productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const cleanDigits = contact.replace(/\D/g, "").slice(-10);
    const normalizedContact =
      /^[6-9]\d{9}$/.test(cleanDigits) && !contact.includes("@")
        ? cleanDigits
        : contact.trim().toLowerCase();

    const saved = await db.addStockNotification({
      id: `stk-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      productTitle: product.title,
      color: color ? sanitizeText(color, 60) : undefined,
      contact: sanitizeText(normalizedContact, 120),
      status: "waiting",
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ notification: saved }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save restock alert right now." },
      { status: 500 }
    );
  }
}
