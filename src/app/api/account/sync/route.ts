import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  getCurrentSession,
  sanitizeText,
} from "@/lib/security";
import type { CartItem } from "@/types/store";

function sanitizeSyncCart(raw: unknown): CartItem[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const clean: CartItem[] = [];
  for (const item of raw.slice(0, 50)) {
    if (!item || typeof item !== "object") continue;
    const c = item as Record<string, unknown>;
    const productId = sanitizeText(String(c.productId || ""), 64);
    const slug = sanitizeText(String(c.slug || ""), 160);
    const title = sanitizeText(String(c.title || ""), 150);
    const price = Number(c.price);
    const mrp = Number(c.mrp);
    const quantity = Number(c.quantity);
    if (!productId || !title || !Number.isFinite(price) || price <= 0) continue;
    const dept =
      c.department === "men" || c.department === "women" || c.department === "home"
        ? c.department
        : "men";
    clean.push({
      productId,
      slug: slug || productId,
      title,
      sku: sanitizeText(String(c.sku || ""), 60),
      image: sanitizeText(String(c.image || "/images/products/cotton-suit-jaipur.svg"), 300),
      price: Math.round(price),
      mrp: Number.isFinite(mrp) && mrp >= price ? Math.round(mrp) : Math.round(price),
      fabric: sanitizeText(String(c.fabric || "Pure Cotton"), 80),
      size: sanitizeText(String(c.size || "Standard"), 80),
      color: sanitizeText(String(c.color || "Default"), 60),
      quantity: Number.isFinite(quantity) ? Math.min(25, Math.max(1, Math.round(quantity))) : 1,
      department: dept,
      customNote: c.customNote ? sanitizeText(String(c.customNote), 120) : undefined,
    });
  }
  return clean;
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, cart: [], wishlist: [] });
  }
  const synced = await db.syncUserCartAndWishlist(session.userId, {});
  return NextResponse.json({
    authenticated: true,
    cart: synced?.cart || [],
    wishlist: synced?.wishlist || [],
  });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }

  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`sync:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many sync requests. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const cart = sanitizeSyncCart(body.cart);
    const wishlist = Array.isArray(body.wishlist)
      ? body.wishlist
          .map((id: unknown) => sanitizeText(String(id || ""), 64))
          .filter(Boolean)
          .slice(0, 100)
      : undefined;

    const synced = await db.syncUserCartAndWishlist(session.userId, {
      cart,
      wishlist,
    });
    return NextResponse.json({ authenticated: true, ...synced });
  } catch {
    return NextResponse.json({ error: "Invalid sync payload" }, { status: 400 });
  }
}

