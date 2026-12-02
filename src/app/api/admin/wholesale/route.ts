import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { getCurrentSession, sanitizeCsvCell, sanitizeText } from "@/lib/security";
import type { WholesaleInquiryStatus } from "@/types/store";

const VALID_STATUSES: WholesaleInquiryStatus[] = [
  "new",
  "quoted",
  "confirmed",
  "dispatched",
  "closed",
];

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const inquiries = await db.getWholesaleInquiries();
  const { searchParams } = new URL(request.url);
  if (searchParams.get("format") === "csv") {
    const header = [
      "InquiryNumber",
      "BusinessName",
      "ContactName",
      "Phone",
      "GSTIN",
      "City",
      "State",
      "Pincode",
      "TotalMeters",
      "EstimatedTotal",
      "QuotedTotal",
      "Status",
      "Transport",
      "CreatedAt",
    ].join(",");

    const rows = inquiries.map((w) =>
      [
        w.inquiryNumber,
        w.businessName,
        w.contactName,
        w.phone,
        w.gstin || "",
        w.city,
        w.state,
        w.pincode,
        w.totalMeters,
        w.estimatedTotal,
        w.quotedTotal ?? "",
        w.status,
        w.transportPreference,
        w.createdAt,
      ]
        .map(sanitizeCsvCell)
        .join(",")
    );

    return new NextResponse([header, ...rows].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="rks-wholesale-inquiries.csv"',
      },
    });
  }

  return NextResponse.json({ wholesaleInquiries: inquiries });
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Missing inquiry id" }, { status: 400 });
    }

    const patch: {
      status?: WholesaleInquiryStatus;
      quotedTotal?: number;
      adminNotes?: string;
    } = {};

    if (body.status && VALID_STATUSES.includes(body.status)) {
      patch.status = body.status;
    }
    if (body.quotedTotal !== undefined && body.quotedTotal !== "") {
      const q = Number(body.quotedTotal);
      if (Number.isFinite(q) && q >= 0) patch.quotedTotal = Math.round(q);
    }
    if (body.adminNotes !== undefined) {
      patch.adminNotes = sanitizeText(String(body.adminNotes), 400);
    }

    const updated = await db.updateWholesaleInquiry(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Wholesale inquiry not found" }, { status: 404 });
    }
    return NextResponse.json({ inquiry: updated });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Unable to update wholesale inquiry");
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Missing inquiry id" }, { status: 400 });
    }

    await db.deleteWholesaleInquiry(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to delete wholesale inquiry");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}

