import { NextResponse } from "next/server";
import { db } from "@/lib/db";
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

  const orders = await db.getOrders();
  const header = [
    "OrderNumber",
    "Date",
    "CustomerName",
    "Phone",
    "City",
    "State",
    "Pincode",
    "PaymentMethod",
    "PaymentStatus",
    "OrderStatus",
    "TrackingNumber",
    "Subtotal",
    "Discount",
    "Shipping",
    "Total",
    "Items",
  ].join(",");

  const rows = orders.map((o) =>
    [
      csvCell(o.orderNumber),
      csvCell(o.createdAt),
      csvCell(o.customerName),
      csvCell(o.customerPhone),
      csvCell(o.shippingAddress.city),
      csvCell(o.shippingAddress.state),
      csvCell(o.shippingAddress.pincode),
      csvCell(o.paymentMethod),
      csvCell(o.paymentStatus),
      csvCell(o.orderStatus),
      csvCell(o.trackingNumber || ""),
      o.subtotal,
      o.discountAmount,
      o.shippingFee,
      o.total,
      csvCell(
        o.items
          .map(
            (i) =>
              `${i.title} (${i.size}${i.customNote ? `, Note: ${i.customNote}` : ""}) x${i.quantity}`
          )
          .join("; ")
      ),
    ].join(",")
  );

  const csv = [header, ...rows].join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rk-and-sons-orders-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
