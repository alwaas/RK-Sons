import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIp, getCurrentSession } from "@/lib/security";
import type { Order } from "@/types/store";

function buildCourierMeta(order: Order) {
  const tn = (order.trackingNumber || "").toUpperCase();
  const courierName = tn.startsWith("TANDA")
    ? "R K & Sons Tanda Local Delivery"
    : tn.startsWith("DLV")
      ? "Delhivery Surface Parcel"
      : tn.startsWith("BD")
        ? "Blue Dart Express"
        : tn.startsWith("VRL") || tn.startsWith("TCI")
          ? "VRL / TCI Bilty Transport"
          : tn
            ? "Assigned Courier Partner"
            : order.paymentMethod === "cod"
              ? "Tanda Local Courier Dispatch"
              : "Pan-India Express Parcel";

  const statusDetail: Record<Order["orderStatus"], string> = {
    pending: "Order received — awaiting payment verification / store packing.",
    confirmed: "Fabric quality checked & neatly packed at R K & Sons, Tanda.",
    shipped: tn
      ? `Dispatched via ${courierName} (${order.trackingNumber}).`
      : "Dispatched from Tanda showroom — courier tracking synced.",
    delivered: "Delivered to shipping address. Thank you for shopping with R K & Sons!",
    cancelled: "Order cancelled and reserved stock released.",
    refunded: "Order refunded to original payment method.",
  };

  return {
    courierName,
    statusMessage: statusDetail[order.orderStatus] || "Processing at store.",
    lastUpdatedAt: order.updatedAt || order.createdAt,
  };
}

export async function GET(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`order-track:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many tracking requests. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const orderNumber = (searchParams.get("orderNumber") || "").trim();
  const phone = (searchParams.get("phone") || "").replace(/\D/g, "").slice(-10);

  if (orderNumber) {
    const order = await db.getOrderByNumber(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const session = await getCurrentSession();
    const isOwner =
      session?.role === "admin" ||
      (session?.userId && order.userId === session.userId) ||
      (phone && order.customerPhone === phone);

    if (!isOwner) {
      return NextResponse.json(
        { error: "Please enter the matching 10-digit mobile number used at checkout." },
        { status: 403 }
      );
    }
    return NextResponse.json({
      order,
      trackingInfo: buildCourierMeta(order),
    });
  }

  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ orders: [] });
  }
  const orders = await db.getOrdersForUser(session.userId);
  return NextResponse.json({
    orders,
    trackingInfoByOrderId: Object.fromEntries(
      orders.map((o) => [o.id, buildCourierMeta(o)])
    ),
  });
}
