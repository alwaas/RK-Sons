import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentSession, sanitizeText } from "@/lib/security";
import { profileUpdateSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in to update profile" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await db.updateUserProfile(session.userId, {
      fullName: sanitizeText(d.fullName, 80),
      phone: d.phone,
      businessName: d.businessName ? sanitizeText(d.businessName, 100) : "",
      gstin: d.gstin ? d.gstin.trim().toUpperCase() : "",
    });

    if (!updated) {
      return NextResponse.json(
        { error: "User profile not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      user: {
        id: updated.id,
        email: updated.email,
        fullName: updated.fullName,
        phone: updated.phone,
        businessName: updated.businessName,
        gstin: updated.gstin,
        role: updated.role,
        addresses: updated.addresses,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to update profile" },
      { status: 500 }
    );
  }
}
