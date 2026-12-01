import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIp, sanitizeText } from "@/lib/security";
import { contactQuerySchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`contact:${ip}`, 6, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many messages. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = contactQuerySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contact submission" },
        { status: 400 }
      );
    }

    const query = await db.addQuery({
      name: sanitizeText(parsed.data.name, 80),
      phone: parsed.data.phone,
      email: parsed.data.email ? sanitizeText(parsed.data.email, 120) : undefined,
      department: parsed.data.department,
      subject: sanitizeText(parsed.data.subject, 120),
      message: sanitizeText(parsed.data.message, 1000),
    });

    return NextResponse.json({ ok: true, query }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to send inquiry right now." },
      { status: 500 }
    );
  }
}
