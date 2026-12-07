import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { getCurrentSession, sanitizeText } from "@/lib/security";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = sanitizeText(String(body.id || ""), 64);
    const status = body.status === "notified" ? "notified" : "waiting";
    if (!id) {
      return NextResponse.json({ error: "Missing alert id" }, { status: 400 });
    }
    const updated = await db.updateStockNotificationStatus(id, status);
    if (!updated) {
      return NextResponse.json({ error: "Stock alert not found" }, { status: 404 });
    }
    return NextResponse.json({ notification: updated });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to update stock alert");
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
    await db.deleteStockNotification(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to delete stock alert");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
