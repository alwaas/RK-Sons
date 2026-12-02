import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendWholesaleInquiryEmail } from "@/lib/email";
import {
  getBaseWholesaleRatePerMeter,
  getWholesaleTier,
  WHOLESALE_MIN_METERS,
} from "@/lib/pricing";
import {
  checkRateLimit,
  getClientIp,
  getCurrentSession,
  sanitizeText,
} from "@/lib/security";
import { wholesaleInquirySchema } from "@/lib/validation";
import type { WholesaleInquiry, WholesaleInquiryItem } from "@/types/store";

export async function GET(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`wholesale-track:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const inquiryNumber = (searchParams.get("inquiryNumber") || "").trim();
  const phone = (searchParams.get("phone") || "").replace(/\D/g, "").slice(-10);

  if (!inquiryNumber) {
    return NextResponse.json(
      { error: "Please enter your Wholesale Inquiry Reference No." },
      { status: 400 }
    );
  }

  const inquiry = await db.getWholesaleInquiryByNumber(inquiryNumber);
  if (!inquiry) {
    return NextResponse.json(
      { error: "Wholesale inquiry not found. Check your Reference Number." },
      { status: 404 }
    );
  }

  const session = await getCurrentSession();
  const isAuthorized =
    session?.role === "admin" || (phone && inquiry.phone === phone);

  if (!isAuthorized) {
    return NextResponse.json(
      { error: "Enter the matching 10-digit WhatsApp/mobile number used on this inquiry." },
      { status: 403 }
    );
  }

  return NextResponse.json({ inquiry });
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`wholesale:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many wholesale requests. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();
    const parsed = wholesaleInquirySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid wholesale form inputs" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const products = await db.getProducts({ includeInactive: false });

    const verifiedItems: WholesaleInquiryItem[] = [];
    for (const reqItem of d.items) {
      const product = products.find((p) => p.id === reqItem.productId);
      if (!product) {
        return NextResponse.json(
          { error: "One or more selected fabrics are unavailable." },
          { status: 400 }
        );
      }

      const moq = Math.max(WHOLESALE_MIN_METERS, product.wholesaleMoqMeters || WHOLESALE_MIN_METERS);
      if (reqItem.meters < moq) {
        return NextResponse.json(
          {
            error: `Minimum ${moq} Metres required for "${product.title}".`,
          },
          { status: 400 }
        );
      }

      const baseRate = getBaseWholesaleRatePerMeter(product);
      const tier = getWholesaleTier(reqItem.meters, baseRate, moq);

      verifiedItems.push({
        productId: product.id,
        slug: product.slug,
        title: product.title,
        sku: product.sku,
        fabric: product.fabric,
        colorMix: sanitizeText(reqItem.colorMix, 80),
        meters: reqItem.meters,
        unitRatePerMeter: tier.unitRatePerMeter,
        tierLabel: tier.tierLabel,
        lineTotal: tier.lineTotal,
      });
    }

    const totalMeters = verifiedItems.reduce((s, i) => s + i.meters, 0);
    const estimatedTotal = verifiedItems.reduce((s, i) => s + i.lineTotal, 0);
    const inquiryNumber = `RKS-WS-${new Date().getFullYear()}-${crypto.randomInt(
      100000,
      999999
    )}`;
    const now = new Date().toISOString();

    const inquiry: WholesaleInquiry = {
      id: `ws-${crypto.randomUUID().slice(0, 8)}`,
      inquiryNumber,
      businessName: sanitizeText(d.businessName, 100),
      contactName: sanitizeText(d.contactName, 80),
      phone: d.phone,
      email: d.email ? sanitizeText(d.email, 120) : undefined,
      gstin: d.gstin ? sanitizeText(d.gstin.toUpperCase(), 15) : undefined,
      city: sanitizeText(d.city, 60),
      state: sanitizeText(d.state, 60),
      pincode: d.pincode,
      department: d.department,
      transportPreference: sanitizeText(d.transportPreference, 80),
      items: verifiedItems,
      totalMeters,
      estimatedTotal,
      notes: d.notes ? sanitizeText(d.notes, 400) : undefined,
      status: "new",
      createdAt: now,
      updatedAt: now,
    };

    const saved = await db.createWholesaleInquiry(inquiry);
    await sendWholesaleInquiryEmail(saved);
    return NextResponse.json({ inquiry: saved }, { status: 201 });
  } catch (err) {
    console.error("Wholesale inquiry failed:", err);
    return NextResponse.json(
      { error: "Unable to submit wholesale inquiry right now." },
      { status: 500 }
    );
  }
}

