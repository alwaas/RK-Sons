import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentSession } from "@/lib/security";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const updated = await db.updateQueryStatus(
      String(body.id || ""),
      body.status
    );
    if (!updated) {
      return NextResponse.json({ error: "Query not found" }, { status: 404 });
    }
    return NextResponse.json({ query: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update query" }, { status: 500 });
  }
}
