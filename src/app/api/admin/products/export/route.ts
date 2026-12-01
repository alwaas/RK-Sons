import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getBaseWholesaleRatePerMeter, WHOLESALE_MIN_METERS } from "@/lib/pricing";
import { getCurrentSession } from "@/lib/security";

function csvCell(value: unknown): string {
  const s = String(value ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const products = await db.getProducts({ includeInactive: true });
  const header = [
    "SKU",
    "Title",
    "Category",
    "Department",
    "Fabric",
    "SalePriceINR",
    "MRPINR",
    "TotalStock",
    "WholesaleMoqMeters",
    "WholesaleBaseRatePerMeter",
    "Active",
  ].join(",");

  const rows = products.map((p) =>
    [
      csvCell(p.sku),
      csvCell(p.title),
      csvCell(p.categoryName),
      csvCell(p.department),
      csvCell(p.fabric),
      p.price,
      p.mrp,
      p.stock,
      p.wholesaleMoqMeters ?? WHOLESALE_MIN_METERS,
      getBaseWholesaleRatePerMeter(p),
      p.isActive ? "Yes" : "Archived",
    ].join(",")
  );

  return new NextResponse([header, ...rows].join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rks-inventory-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}

