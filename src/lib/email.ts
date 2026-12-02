import { Resend } from "resend";
import { formatINR } from "@/lib/pricing";
import { escapeHtml, safeHttpUrl } from "@/lib/security";
import type { Order, WholesaleInquiry } from "@/types/store";

export async function sendOrderConfirmationEmail(order: Order): Promise<{
  sent: boolean;
  mode: "resend" | "skipped";
}> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !order.customerEmail) {
    return { sent: false, mode: "skipped" };
  }

  try {
    const resend = new Resend(apiKey);
    const itemsHtml = order.items
      .map(
        (item) =>
          `<tr>
            <td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(item.title)} (${escapeHtml(item.size)}, ${escapeHtml(item.color)}) × ${item.quantity}${item.customNote ? `<br/><small style="color:#6B1D2F;">Note: ${escapeHtml(item.customNote)}</small>` : ""}</td>
            <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${escapeHtml(formatINR(item.price * item.quantity))}</td>
          </tr>`
      )
      .join("");

    await resend.emails.send({
      from: process.env.EMAIL_FROM || "R K & Sons <orders@rkandsons.in>",
      to: order.customerEmail,
      subject: `Order Confirmed: ${order.orderNumber} — R K & Sons`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1F1D1A;">
          <h2 style="color:#6B1D2F;">Thank you for shopping with R K &amp; Sons!</h2>
          <p>Namaste ${escapeHtml(order.customerName)}, your order <strong>${escapeHtml(order.orderNumber)}</strong> has been received.</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0;">
            ${itemsHtml}
            <tr><td style="padding:8px 0;">Shipping</td><td style="text-align:right;">${order.shippingFee === 0 ? "FREE" : escapeHtml(formatINR(order.shippingFee))}</td></tr>
            ${order.discountAmount > 0 ? `<tr><td style="padding:8px 0;color:#166534;">Discount (${escapeHtml(order.couponCode || "")})</td><td style="text-align:right;color:#166534;">-${escapeHtml(formatINR(order.discountAmount))}</td></tr>` : ""}
            <tr><td style="padding:12px 0;font-weight:bold;">Total</td><td style="text-align:right;font-weight:bold;color:#6B1D2F;">${escapeHtml(formatINR(order.total))}</td></tr>
          </table>
          <p><strong>Payment Method:</strong> ${order.paymentMethod === "cod" ? "Cash on Delivery (Tanda Area)" : "Online Payment (Razorpay)"}</p>
          <p><strong>Delivery Address:</strong><br/>${escapeHtml(order.shippingAddress.line1)}, ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)} - ${escapeHtml(order.shippingAddress.pincode)}</p>
          <p style="font-size:13px;color:#756E64;">Need help? WhatsApp Men's &amp; Support: 8887545425 | Women's Dept: 7860711856</p>
        </div>
      `,
    });
    return { sent: true, mode: "resend" };
  } catch {
    return { sent: false, mode: "skipped" };
  }
}

export async function sendPasswordResetOtpEmail(
  email: string,
  otp: string
): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false };

  try {
    const resend = new Resend(apiKey);
    await resend.emails.send({
      from: process.env.EMAIL_FROM || "R K & Sons <orders@rkandsons.in>",
      to: email,
      subject: "Password Reset OTP — R K & Sons",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1F1D1A;">
          <h2 style="color:#6B1D2F;">R K &amp; Sons Password Reset</h2>
          <p>Use this 6-digit verification code to reset your password (valid for 10 minutes):</p>
          <p style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#6B1D2F;">${escapeHtml(otp)}</p>
          <p style="font-size:12px;color:#756E64;">If you did not request this, you can safely ignore this email.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch {
    return { sent: false };
  }
}

export async function sendOrderShippedEmail(order: Order): Promise<{
  sent: boolean;
}> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !order.customerEmail) return { sent: false };

  const cleanTrackingUrl = safeHttpUrl(order.trackingUrl);

  try {
    const resend = new Resend(apiKey);
    await resend.emails.send({
      from: process.env.EMAIL_FROM || "R K & Sons <orders@rkandsons.in>",
      to: order.customerEmail,
      subject: `Shipped: ${order.orderNumber} — R K & Sons`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1F1D1A;">
          <h2 style="color:#6B1D2F;">Your R K &amp; Sons Order Has Shipped!</h2>
          <p>Namaste ${escapeHtml(order.customerName)}, your order <strong>${escapeHtml(order.orderNumber)}</strong> is on its way to ${escapeHtml(order.shippingAddress.city)} (${escapeHtml(order.shippingAddress.pincode)}).</p>
          ${order.trackingNumber ? `<p><strong>Tracking ID:</strong> ${escapeHtml(order.trackingNumber)}</p>` : ""}
          ${cleanTrackingUrl ? `<p><a href="${escapeHtml(cleanTrackingUrl)}" style="color:#6B1D2F;font-weight:bold;">Track Shipment Online →</a></p>` : ""}
          <p style="font-size:13px;color:#756E64;">Need assistance? WhatsApp: 8887545425 (Men&apos;s/Orders) | 7860711856 (Women&apos;s)</p>
        </div>
      `,
    });
    return { sent: true };
  } catch {
    return { sent: false };
  }
}

export async function sendWholesaleInquiryEmail(inquiry: WholesaleInquiry): Promise<{
  sent: boolean;
}> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !inquiry.email) return { sent: false };

  try {
    const resend = new Resend(apiKey);
    const rows = inquiry.items
      .map(
        (i) =>
          `<tr>
            <td style="padding:6px 0;border-bottom:1px solid #eee;">${escapeHtml(i.title)} (${escapeHtml(i.colorMix)}) — ${i.meters} Mtr</td>
            <td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right;">${escapeHtml(formatINR(i.lineTotal))}</td>
          </tr>`
      )
      .join("");

    await resend.emails.send({
      from: process.env.EMAIL_FROM || "R K & Sons <orders@rkandsons.in>",
      to: inquiry.email,
      subject: `Wholesale Estimate Received: ${inquiry.inquiryNumber} — R K & Sons`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1F1D1A;">
          <h2 style="color:#6B1D2F;">R K &amp; Sons Wholesale Desk</h2>
          <p>Namaste ${escapeHtml(inquiry.contactName)} (${escapeHtml(inquiry.businessName)}), your bulk inquiry <strong>${escapeHtml(inquiry.inquiryNumber)}</strong> (${inquiry.totalMeters} Mtr total) has been logged.</p>
          <table style="width:100%;border-collapse:collapse;margin:14px 0;">
            ${rows}
            <tr><td style="padding:10px 0;font-weight:bold;">Estimated Bulk Total</td><td style="text-align:right;font-weight:bold;color:#6B1D2F;">${escapeHtml(formatINR(inquiry.estimatedTotal))}</td></tr>
          </table>
          <p style="font-size:13px;color:#756E64;">Our Tanda wholesale desk will share final bilty/transport dispatch rates shortly. Track live on our Wholesale page using ${escapeHtml(inquiry.inquiryNumber)} &amp; your phone.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch {
    return { sent: false };
  }
}
