import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentSession, sanitizeText } from "@/lib/security";
import { savedAddressSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in to save addresses" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = savedAddressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid address details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const saved = await db.addUserAddress(session.userId, {
      label: sanitizeText(d.label, 30),
      fullName: sanitizeText(d.fullName, 80),
      phone: d.phone,
      email: d.email ? sanitizeText(d.email, 120) : undefined,
      line1: sanitizeText(d.line1, 160),
      line2: d.line2 ? sanitizeText(d.line2, 120) : undefined,
      landmark: d.landmark ? sanitizeText(d.landmark, 100) : undefined,
      city: sanitizeText(d.city, 60),
      state: sanitizeText(d.state, 60),
      pincode: d.pincode,
      isDefault: d.isDefault,
    });

    if (!saved) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 });
    }
    return NextResponse.json({ address: saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to save address" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") || "").trim();
  if (!id) {
    return NextResponse.json({ error: "Missing address id" }, { status: 400 });
  }

  await db.deleteUserAddress(session.userId, id);
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Missing address id" }, { status: 400 });
    }
    const ok = await db.setDefaultUserAddress(session.userId, id);
    if (!ok) {
      return NextResponse.json({ error: "Address not found" }, { status: 404 });
    }
    const user = await db.getUserById(session.userId);
    return NextResponse.json({ addresses: user?.addresses || [] });
  } catch {
    return NextResponse.json(
      { error: "Unable to set default address" },
      { status: 500 }
    );
  }
}

