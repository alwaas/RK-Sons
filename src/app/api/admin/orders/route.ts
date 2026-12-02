import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendOrderShippedEmail } from "@/lib/email";
import { getCurrentSession, safeHttpUrl, sanitizeText } from "@/lib/security";
import type { OrderStatus } from "@/types/store";

const ALLOWED_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const orderId = String(body.orderId || "");
    const orderStatus = body.orderStatus as OrderStatus | undefined;

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }
    if (orderStatus && !ALLOWED_STATUSES.includes(orderStatus)) {
      return NextResponse.json({ error: "Invalid order status" }, { status: 400 });
    }

    const updated = await db.updateOrderStatus(orderId, {
      orderStatus,
      paymentStatus: body.paymentStatus,
      trackingNumber:
        body.trackingNumber !== undefined
          ? sanitizeText(String(body.trackingNumber), 80)
          : undefined,
      trackingUrl:
        body.trackingUrl !== undefined
          ? safeHttpUrl(String(body.trackingUrl)) || ""
          : undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (orderStatus === "shipped") {
      await sendOrderShippedEmail(updated);
    }
    return NextResponse.json({ order: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
