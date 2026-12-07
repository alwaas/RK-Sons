import { sanitizeCsvCell } from "@/lib/security";
import type { Order } from "@/types/store";

export interface OrderGstBreakdown {
  orderNumber: string;
  invoiceDate: string;
  customerState: string;
  supplyType: "Intra-State (UP)" | "Inter-State";
  hsnCode: string;
  invoiceValue: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalGst: number;
}

export interface MonthlyGstSummary {
  month: string;
  orderCount: number;
  invoiceValue: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalGst: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function calculateOrderGstBreakdown(
  order: Pick<Order, "orderNumber" | "createdAt" | "total" | "shippingAddress">,
  storeState = "Uttar Pradesh"
): OrderGstBreakdown {
  const invoiceValue = Math.max(0, round2(order.total));
  const taxableValue = round2(invoiceValue / 1.05);
  const totalGst = round2(invoiceValue - taxableValue);

  const customerState = (order.shippingAddress?.state || storeState).trim();
  const isIntraState =
    customerState.toLowerCase() === storeState.trim().toLowerCase();

  const cgst = isIntraState ? round2(totalGst / 2) : 0;
  const sgst = isIntraState ? round2(totalGst - cgst) : 0;
  const igst = isIntraState ? 0 : totalGst;

  return {
    orderNumber: order.orderNumber,
    invoiceDate: order.createdAt.slice(0, 10),
    customerState: customerState || storeState,
    supplyType: isIntraState ? "Intra-State (UP)" : "Inter-State",
    hsnCode: "5208 / 5407",
    invoiceValue,
    taxableValue,
    cgst,
    sgst,
    igst,
    totalGst,
  };
}

export function summarizeMonthlyGst(orders: Order[]): {
  months: MonthlyGstSummary[];
  totals: MonthlyGstSummary;
} {
  const billable = orders.filter(
    (o) => o.orderStatus !== "cancelled" && o.orderStatus !== "refunded"
  );
  const map = new Map<string, MonthlyGstSummary>();

  const totals: MonthlyGstSummary = {
    month: "ALL",
    orderCount: 0,
    invoiceValue: 0,
    taxableValue: 0,
    cgst: 0,
    sgst: 0,
    igst: 0,
    totalGst: 0,
  };

  for (const order of billable) {
    const row = calculateOrderGstBreakdown(order);
    const monthKey = (order.createdAt || "").slice(0, 7) || "Unknown";
    const bucket = map.get(monthKey) || {
      month: monthKey,
      orderCount: 0,
      invoiceValue: 0,
      taxableValue: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalGst: 0,
    };

    bucket.orderCount += 1;
    bucket.invoiceValue = round2(bucket.invoiceValue + row.invoiceValue);
    bucket.taxableValue = round2(bucket.taxableValue + row.taxableValue);
    bucket.cgst = round2(bucket.cgst + row.cgst);
    bucket.sgst = round2(bucket.sgst + row.sgst);
    bucket.igst = round2(bucket.igst + row.igst);
    bucket.totalGst = round2(bucket.totalGst + row.totalGst);
    map.set(monthKey, bucket);

    totals.orderCount += 1;
    totals.invoiceValue = round2(totals.invoiceValue + row.invoiceValue);
    totals.taxableValue = round2(totals.taxableValue + row.taxableValue);
    totals.cgst = round2(totals.cgst + row.cgst);
    totals.sgst = round2(totals.sgst + row.sgst);
    totals.igst = round2(totals.igst + row.igst);
    totals.totalGst = round2(totals.totalGst + row.totalGst);
  }

  const months = Array.from(map.values()).sort((a, b) =>
    b.month.localeCompare(a.month)
  );
  return { months, totals };
}

export function buildGstCsv(orders: Order[]): string {
  const billable = orders.filter(
    (o) => o.orderStatus !== "cancelled" && o.orderStatus !== "refunded"
  );
  const headers = [
    "Order Number",
    "Invoice Date",
    "Customer Name",
    "Place of Supply (State)",
    "Supply Type",
    "HSN / SAC",
    "GST Rate (%)",
    "Taxable Value (INR)",
    "CGST 2.5% (INR)",
    "SGST 2.5% (INR)",
    "IGST 5% (INR)",
    "Total GST (INR)",
    "Invoice Total (INR)",
    "Payment Method",
    "Payment Status",
    "Order Status",
  ];

  const rows = billable.map((o) => {
    const g = calculateOrderGstBreakdown(o);
    return [
      o.orderNumber,
      g.invoiceDate,
      o.customerName,
      g.customerState,
      g.supplyType,
      g.hsnCode,
      "5%",
      g.taxableValue.toFixed(2),
      g.cgst.toFixed(2),
      g.sgst.toFixed(2),
      g.igst.toFixed(2),
      g.totalGst.toFixed(2),
      g.invoiceValue.toFixed(2),
      o.paymentMethod.toUpperCase(),
      o.paymentStatus,
      o.orderStatus,
    ]
      .map(sanitizeCsvCell)
      .join(",");
  });

  return [headers.map(sanitizeCsvCell).join(","), ...rows].join("\n");
}
