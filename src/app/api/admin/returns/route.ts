import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { getCurrentSession, sanitizeText } from "@/lib/security";
import type { ReturnRequestStatus } from "@/types/store";

const ALLOWED_STATUSES: ReturnRequestStatus[] = [
  "requested",
  "approved",
  "pickup-scheduled",
  "completed",
  "rejected",
];

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = sanitizeText(String(body.id || ""), 64);
    const status = body.status as ReturnRequestStatus | undefined;

    if (!id) {
      return NextResponse.json({ error: "Missing request id" }, { status: 400 });
    }
    if (status && !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid return status" }, { status: 400 });
    }

    const updated = await db.updateReturnRequest(id, {
      status,
      adminNotes:
        body.adminNotes !== undefined
          ? sanitizeText(String(body.adminNotes), 300)
          : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Return request not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ request: updated });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to update return request");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = sanitizeText(searchParams.get("id") || "", 64);
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }
    await db.deleteReturnRequest(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to delete return request");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
