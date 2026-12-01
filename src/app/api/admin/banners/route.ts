import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { getCurrentSession, sanitizeText } from "@/lib/security";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const title = sanitizeText(String(body.title || ""), 140);
    if (!title) {
      return NextResponse.json({ error: "Banner title required" }, { status: 400 });
    }
    const placement =
      body.placement === "mid-page" || body.placement === "festival"
        ? body.placement
        : "hero";
    const saved = await db.upsertBanner({
      id: body.id || `ban-${crypto.randomUUID().slice(0, 6)}`,
      title,
      subtitle: sanitizeText(String(body.subtitle || ""), 240),
      ctaText: sanitizeText(String(body.ctaText || "Shop Now"), 40),
      ctaLink: sanitizeText(String(body.ctaLink || "/shop"), 120),
      imageUrl: sanitizeText(
        String(body.imageUrl || "/images/hero-banner.jpg"),
        300
      ),
      placement,
      isActive: body.isActive !== false,
      sortOrder: Number(body.sortOrder || 1),
    });
    revalidateStorefront();
    return NextResponse.json({ banner: saved });
  } catch {
    return NextResponse.json({ error: "Failed to save banner" }, { status: 500 });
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
  await db.deleteBanner(id);
  revalidateStorefront();
  return NextResponse.json({ ok: true });
}

