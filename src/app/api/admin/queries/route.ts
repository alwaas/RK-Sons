import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { getCurrentSession, sanitizeText } from "@/lib/security";
import type { ContactQuery } from "@/types/store";

const ALLOWED_QUERY_STATUSES: ContactQuery["status"][] = [
  "new",
  "in-progress",
  "resolved",
];

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = sanitizeText(String(body.id || ""), 64);
    const status = body.status as ContactQuery["status"];
    if (!id) {
      return NextResponse.json({ error: "Missing query id" }, { status: 400 });
    }
    if (!ALLOWED_QUERY_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid query status" }, { status: 400 });
    }
    const updated = await db.updateQueryStatus(id, status);
    if (!updated) {
      return NextResponse.json({ error: "Query not found" }, { status: 404 });
    }
    return NextResponse.json({ query: updated });
  } catch (err) {
    const formatted = formatDbWriteError(err, "Failed to update query");
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
