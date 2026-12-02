import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentSession, sanitizeCsvCell } from "@/lib/security";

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
      sanitizeCsvCell(o.orderNumber),
      sanitizeCsvCell(o.createdAt),
      sanitizeCsvCell(o.customerName),
      sanitizeCsvCell(o.customerPhone),
      sanitizeCsvCell(o.shippingAddress.city),
      sanitizeCsvCell(o.shippingAddress.state),
      sanitizeCsvCell(o.shippingAddress.pincode),
      sanitizeCsvCell(o.paymentMethod),
      sanitizeCsvCell(o.paymentStatus),
      sanitizeCsvCell(o.orderStatus),
      sanitizeCsvCell(o.trackingNumber || ""),
      o.subtotal,
      o.discountAmount,
      o.shippingFee,
      o.total,
      sanitizeCsvCell(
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
