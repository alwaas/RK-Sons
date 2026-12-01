import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentSession } from "@/lib/security";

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
  try {
    const body = await request.json();
    const synced = await db.syncUserCartAndWishlist(session.userId, {
      cart: Array.isArray(body.cart) ? body.cart.slice(0, 50) : undefined,
      wishlist: Array.isArray(body.wishlist)
        ? body.wishlist.slice(0, 100)
        : undefined,
    });
    return NextResponse.json({ authenticated: true, ...synced });
  } catch {
    return NextResponse.json({ error: "Invalid sync payload" }, { status: 400 });
  }
}

