import { buildWhatsAppUrl, formatINR } from "@/lib/pricing";
import type { Order } from "@/types/store";

export type OrderDispatchInput = Pick<
  Order,
  "orderNumber" | "customerName" | "customerPhone" | "orderStatus" | "total"
> &
  Partial<Pick<Order, "paymentMethod" | "trackingNumber" | "trackingUrl">>;

export function inferCourierName(
  trackingNumber = "",
  paymentMethod: "cod" | "razorpay" = "razorpay"
): string {
  const tn = trackingNumber.trim().toUpperCase();
  if (tn.startsWith("TANDA")) return "R K & Sons Tanda Local Delivery";
  if (tn.startsWith("DLV")) return "Delhivery Surface Parcel";
  if (tn.startsWith("BD")) return "Blue Dart Express";
  if (tn.startsWith("DTDC")) return "DTDC Courier";
  if (tn.startsWith("IP") || tn.startsWith("EW")) return "India Post Speed Parcel";
  if (tn.startsWith("VRL") || tn.startsWith("TCI")) {
    return "VRL / TCI Bilty Transport";
  }
  if (tn) return "Assigned Courier Partner";
  return paymentMethod === "cod"
    ? "Tanda Local Courier Dispatch"
    : "Pan-India Express Parcel";
}

export function inferCourierTrackingUrl(trackingNumber = ""): string {
  const clean = trackingNumber.trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if (!clean) return "";
  const upper = clean.toUpperCase();
  if (upper.startsWith("DLV")) {
    return `https://www.delhivery.com/track/package/${clean}`;
  }
  if (upper.startsWith("BD")) {
    return `https://www.bluedart.com/tracking?trackNo=${clean}`;
  }
  if (upper.startsWith("DTDC")) {
    return `https://www.dtdc.in/trace.asp?strCnno=${clean}`;
  }
  if (upper.startsWith("IP") || upper.startsWith("EW")) {
    return "https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx";
  }
  if (upper.startsWith("SR")) {
    return `https://shiprocket.co/tracking/${clean}`;
  }
  return "";
}

export function buildWhatsAppDispatchMessage(
  order: OrderDispatchInput,
  siteUrl = "https://rk-sons-tanda.vercel.app"
): string {
  const courier = inferCourierName(
    order.trackingNumber || "",
    order.paymentMethod
  );
  const lines = [
    `Namaste ${order.customerName}!`,
    `Update from *R K & Sons, Tanda* for your order *${order.orderNumber}*:`,
    `• Status: *${order.orderStatus.toUpperCase()}* (${formatINR(order.total)})`,
    `• Courier: ${courier}`,
  ];
  if (order.trackingNumber) {
    lines.push(`• Tracking / AWB: *${order.trackingNumber}*`);
  }
  const trackUrl =
    order.trackingUrl || inferCourierTrackingUrl(order.trackingNumber || "");
  if (trackUrl) {
    lines.push(`• Courier Link: ${trackUrl}`);
  }
  lines.push(`• Store Tracker: ${siteUrl}/orders`);
  return lines.join("\n");
}

export function buildCustomerWhatsAppDispatchUrl(
  order: OrderDispatchInput,
  siteUrl = "https://rk-sons-tanda.vercel.app"
): string {
  const cleanPhone = order.customerPhone.replace(/\D/g, "").slice(-10);
  const fullPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  return buildWhatsAppUrl(
    fullPhone,
    buildWhatsAppDispatchMessage(order, siteUrl)
  );
}
