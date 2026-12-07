import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildGstCsv } from "@/lib/gst";
import { getCurrentSession } from "@/lib/security";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const orders = await db.getOrders();
  const csv = buildGstCsv(orders);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rk-sons-gstr1-tax-summary.csv"',
    },
  });
}
