import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { checkRateLimit, getClientIp, getCurrentSession } from "@/lib/security";
import { customerCancelOrderSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`order-cancel:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = customerCancelOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid cancellation details" },
        { status: 400 }
      );
    }

    const { orderNumber, phone } = parsed.data;
    const order = await db.getOrderByNumber(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const session = await getCurrentSession();
    const isOwner =
      (session?.userId && order.userId === session.userId) ||
      order.customerPhone === phone;

    if (!isOwner) {
      return NextResponse.json(
        { error: "Phone number does not match the checkout number for this order." },
        { status: 403 }
      );
    }

    if (order.orderStatus !== "pending") {
      return NextResponse.json(
        {
          error: `Only pending orders can be self-cancelled online. Status is "${order.orderStatus}" — please contact WhatsApp support.`,
        },
        { status: 400 }
      );
    }

    if (order.paymentStatus === "paid") {
      return NextResponse.json(
        {
          error:
            "Prepaid orders cannot be auto-refunded online. Please contact our WhatsApp desk for verified refund processing.",
        },
        { status: 400 }
      );
    }

    const updated = await db.updateOrderStatus(order.id, {
      orderStatus: "cancelled",
      paymentStatus: order.paymentStatus,
    });

    revalidateStorefront();
    return NextResponse.json({ order: updated });
  } catch {
    return NextResponse.json({ error: "Unable to cancel order" }, { status: 500 });
  }
}

