import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIp, sanitizeText } from "@/lib/security";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`newsletter:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const contact = sanitizeText(String(body.contact || ""), 120);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const isPhone = /^[6-9]\d{9}$/.test(contact.replace(/\D/g, "").slice(-10));

    if (!isEmail && !isPhone) {
      return NextResponse.json(
        { error: "Enter a valid email or 10-digit WhatsApp number" },
        { status: 400 }
      );
    }

    await db.addNewsletterSubscriber(contact);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to subscribe" }, { status: 500 });
  }
}
