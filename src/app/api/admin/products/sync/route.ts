import { NextResponse } from "next/server";
import { formatDbWriteError } from "@/lib/admin-helpers";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { getCurrentSession } from "@/lib/security";

export async function POST() {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const result = await db.syncSeedCatalog();
    revalidateStorefront();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const formatted = formatDbWriteError(
      err,
      "Failed to sync default catalog"
    );
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
