import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { revalidateStorefront } from "@/lib/revalidate";
import {
  checkRateLimit,
  getClientIp,
  signOrderReceiptToken,
  verifyRazorpaySignature,
} from "@/lib/security";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`order-verify:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { verified: false, error: `Too many requests. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const orderId = String(body.orderId || "").trim();
    const razorpayOrderId = String(body.razorpayOrderId || "").trim();
    const razorpayPaymentId = String(body.razorpayPaymentId || "").trim();
    const razorpaySignature = String(body.razorpaySignature || "").trim();
    const failed = Boolean(body.failed);

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    const existing = await db.getOrderByNumber(orderId);
    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (existing.paymentMethod !== "razorpay") {
      return NextResponse.json(
        { verified: false, error: "Order does not use online payment" },
        { status: 400 }
      );
    }

    // Never allow re-cancelling or downgrading already paid/settled orders
    if (
      existing.paymentStatus === "paid" ||
      existing.orderStatus === "delivered" ||
      existing.orderStatus === "shipped"
    ) {
      if (failed) {
        return NextResponse.json(
          { verified: false, error: "Order is already finalized" },
          { status: 409 }
        );
      }
      return NextResponse.json({
        verified: true,
        order: existing,
        receiptToken: signOrderReceiptToken(existing.orderNumber),
      });
    }

    if (existing.orderStatus === "cancelled" || existing.paymentStatus === "failed") {
      return NextResponse.json(
        { verified: false, error: "Order has already been cancelled" },
        { status: 409 }
      );
    }

    if (failed) {
      const updated = await db.updateOrderStatus(existing.id, {
        paymentStatus: "failed",
        orderStatus: "cancelled",
      });
      revalidateStorefront();
      return NextResponse.json({ verified: false, order: updated });
    }

    // Bind Razorpay Order ID strictly to prevent cross-order signature replay
    if (
      !razorpayOrderId ||
      !existing.razorpayOrderId ||
      existing.razorpayOrderId !== razorpayOrderId
    ) {
      return NextResponse.json(
        { verified: false, error: "Razorpay order mismatch" },
        { status: 400 }
      );
    }

    const valid = verifyRazorpaySignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    );
    if (!valid) {
      await db.updateOrderStatus(existing.id, {
        paymentStatus: "failed",
        orderStatus: "cancelled",
      });
      revalidateStorefront();
      return NextResponse.json(
        { verified: false, error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    const updated = await db.updateOrderStatus(existing.id, {
      paymentStatus: "paid",
      orderStatus: "confirmed",
      razorpayPaymentId,
    });

    if (updated) {
      await sendOrderConfirmationEmail(updated);
    }

    return NextResponse.json({
      verified: true,
      order: updated,
      receiptToken: updated
        ? signOrderReceiptToken(updated.orderNumber)
        : undefined,
    });
  } catch {
    return NextResponse.json(
      { verified: false, error: "Payment verification error" },
      { status: 500 }
    );
  }
}
