import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentSession, sanitizeText } from "@/lib/security";
import { shippingAddressSchema } from "@/lib/validation";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  const user = await db.getUserById(session.userId);
  if (!user) return NextResponse.json({ user: null });
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      businessName: user.businessName,
      gstin: user.gstin,
      role: user.role,
      addresses: user.addresses,
    },
  });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = shippingAddressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid address" },
        { status: 400 }
      );
    }
    const saved = await db.addUserAddress(session.userId, {
      ...parsed.data,
      label: sanitizeText(String(body.label || "Home"), 30),
      isDefault: Boolean(body.isDefault),
    });
    return NextResponse.json({ address: saved });
  } catch {
    return NextResponse.json({ error: "Unable to save address" }, { status: 500 });
  }
}
