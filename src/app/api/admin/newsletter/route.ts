import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { getCurrentSession, sanitizeCsvCell } from "@/lib/security";

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const subscribers = await db.getNewsletterSubscribers();
  const { searchParams } = new URL(request.url);
  if (searchParams.get("format") === "csv") {
    const csv = ["Contact", ...subscribers.map((c) => sanitizeCsvCell(c))].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="rks-newsletter-subscribers.csv"',
      },
    });
  }

  return NextResponse.json({ subscribers });
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const contact = (searchParams.get("contact") || "").trim();
    if (!contact) {
      return NextResponse.json({ error: "Missing contact" }, { status: 400 });
    }

    await db.removeNewsletterSubscriber(contact);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to remove subscriber");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}

