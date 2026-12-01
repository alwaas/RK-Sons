import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { revalidateStorefront } from "@/lib/revalidate";
import { verifyRazorpayWebhookSignature } from "@/lib/security";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const sig = request.headers.get("x-razorpay-signature") || "";

  if (!verifyRazorpayWebhookSignature(rawBody, sig)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string } };
        order?: { entity?: { id?: string } };
      };
    };

    const paymentEntity = event.payload?.payment?.entity;
    const rzOrderId =
      paymentEntity?.order_id || event.payload?.order?.entity?.id;
    const rzPaymentId = paymentEntity?.id;

    if (!rzOrderId) {
      return NextResponse.json({ received: true });
    }

    const order = await db.getOrderByRazorpayOrderId(rzOrderId);
    if (!order) {
      return NextResponse.json({ received: true });
    }

    if (event.event === "payment.captured" || event.event === "order.paid") {
      if (order.paymentStatus !== "paid") {
        const updated = await db.updateOrderStatus(order.id, {
          paymentStatus: "paid",
          orderStatus: "confirmed",
          razorpayPaymentId: rzPaymentId,
        });
        if (updated) await sendOrderConfirmationEmail(updated);
      }
    } else if (event.event === "payment.failed") {
      if (order.paymentStatus !== "paid") {
        await db.updateOrderStatus(order.id, {
          paymentStatus: "failed",
          orderStatus: "cancelled",
        });
        revalidateStorefront();
      }
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Malformed webhook payload" }, { status: 400 });
  }
}

