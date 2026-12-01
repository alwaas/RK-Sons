import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { getCurrentSession, sanitizeText } from "@/lib/security";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const codAllowedPincodes = Array.isArray(body.codAllowedPincodes)
      ? body.codAllowedPincodes
          .map((p: unknown) => String(p).trim())
          .filter((p: string) => /^[1-9]\d{5}$/.test(p))
      : undefined;

    const updated = await db.updateSettings({
      freeShippingThreshold:
        body.freeShippingThreshold !== undefined
          ? Math.max(0, Number(body.freeShippingThreshold))
          : undefined,
      standardShippingFee:
        body.standardShippingFee !== undefined
          ? Math.max(0, Number(body.standardShippingFee))
          : undefined,
      codEnabled:
        body.codEnabled !== undefined ? Boolean(body.codEnabled) : undefined,
      codFee: body.codFee !== undefined ? Math.max(0, Number(body.codFee)) : undefined,
      codAllowedPincodes,
      announcementText:
        body.announcementText !== undefined
          ? sanitizeText(String(body.announcementText), 240)
          : undefined,
      heroTitle:
        body.heroTitle !== undefined
          ? sanitizeText(String(body.heroTitle), 140)
          : undefined,
      heroSubtitle:
        body.heroSubtitle !== undefined
          ? sanitizeText(String(body.heroSubtitle), 320)
          : undefined,
      promoBannerTitle:
        body.promoBannerTitle !== undefined
          ? sanitizeText(String(body.promoBannerTitle), 140)
          : undefined,
      promoBannerSubtitle:
        body.promoBannerSubtitle !== undefined
          ? sanitizeText(String(body.promoBannerSubtitle), 240)
          : undefined,
      promoBannerCode:
        body.promoBannerCode !== undefined
          ? sanitizeText(String(body.promoBannerCode), 30).toUpperCase()
          : undefined,
      promoBannerActive:
        body.promoBannerActive !== undefined
          ? Boolean(body.promoBannerActive)
          : undefined,
    });

    // Clean undefined keys
    const fresh = await db.getSettings();
    revalidateStorefront();
    return NextResponse.json({ settings: updated || fresh });
  } catch {
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
