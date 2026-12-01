import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { revalidateStorefront } from "@/lib/revalidate";
import { signOrderReceiptToken, verifyRazorpaySignature } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderId = String(body.orderId || "");
    const razorpayOrderId = String(body.razorpayOrderId || "");
    const razorpayPaymentId = String(body.razorpayPaymentId || "");
    const razorpaySignature = String(body.razorpaySignature || "");
    const failed = Boolean(body.failed);

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    if (failed) {
      const updated = await db.updateOrderStatus(orderId, {
        paymentStatus: "failed",
        orderStatus: "cancelled",
      });
      revalidateStorefront();
      return NextResponse.json({ verified: false, order: updated });
    }

    const valid = verifyRazorpaySignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    );
    if (!valid) {
      await db.updateOrderStatus(orderId, {
        paymentStatus: "failed",
        orderStatus: "cancelled",
      });
      return NextResponse.json(
        { verified: false, error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    const updated = await db.updateOrderStatus(orderId, {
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
