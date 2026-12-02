import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { getCurrentSession, safeHttpUrl, sanitizeText } from "@/lib/security";

function safeRelativeOrHttp(raw: string, fallback: string): string {
  const clean = sanitizeText(raw, 300);
  if (clean.startsWith("/") && !clean.startsWith("//")) return clean;
  return safeHttpUrl(clean) || fallback;
}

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
    const rawOrder = Number(body.sortOrder);
    const saved = await db.upsertBanner({
      id: body.id ? sanitizeText(String(body.id), 40) : `ban-${crypto.randomUUID().slice(0, 6)}`,
      title,
      subtitle: sanitizeText(String(body.subtitle || ""), 240),
      ctaText: sanitizeText(String(body.ctaText || "Shop Now"), 40),
      ctaLink: safeRelativeOrHttp(String(body.ctaLink || "/shop"), "/shop"),
      imageUrl: safeRelativeOrHttp(
        String(body.imageUrl || "/images/hero-banner.jpg"),
        "/images/hero-banner.jpg"
      ),
      placement,
      isActive: body.isActive !== false,
      sortOrder: Number.isFinite(rawOrder) ? Math.min(999, Math.max(1, Math.round(rawOrder))) : 1,
    });
    revalidateStorefront();
    return NextResponse.json({ banner: saved });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to save banner");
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
    await db.deleteBanner(id);
    revalidateStorefront();
    return NextResponse.json({ ok: true });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to delete banner");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}

