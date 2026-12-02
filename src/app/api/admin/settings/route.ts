import { NextResponse } from "next/server";
import { formatDbWriteError, normalizeCodPincodes } from "@/lib/admin-helpers";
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
      ? normalizeCodPincodes(body.codAllowedPincodes.map((p: unknown) => String(p)).join(","))
      : undefined;

    const toIntOrUndef = (v: unknown) => {
      if (v === undefined || v === "") return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.round(n)) : undefined;
    };

    const updated = await db.updateSettings({
      freeShippingThreshold: toIntOrUndef(body.freeShippingThreshold),
      standardShippingFee: toIntOrUndef(body.standardShippingFee),
      codEnabled:
        body.codEnabled !== undefined ? Boolean(body.codEnabled) : undefined,
      codFee: toIntOrUndef(body.codFee),
      codAllowedPincodes,
      announcementText:
        body.announcementText !== undefined
          ? sanitizeText(String(body.announcementText), 240)
          : undefined,
      heroBadge:
        body.heroBadge !== undefined
          ? sanitizeText(String(body.heroBadge), 120)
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
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to update settings");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
