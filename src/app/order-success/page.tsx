import Link from "next/link";
import { CheckCircle2, Lock, MessageCircle, Package } from "lucide-react";
import { PrintInvoiceButton } from "@/components/PrintInvoiceButton";
import { PurchaseTracker } from "@/components/PurchaseTracker";
import { db } from "@/lib/db";
import { buildWhatsAppUrl, formatINR } from "@/lib/pricing";
import { getCurrentSession, verifyOrderReceiptToken } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; token?: string }>;
}) {
  const { order: orderNumber, token } = await searchParams;
  const [order, settings, session] = await Promise.all([
    orderNumber ? db.getOrderByNumber(orderNumber) : null,
    db.getSettings(),
    getCurrentSession(),
  ]);

  const authorized =
    Boolean(order && orderNumber) &&
    (verifyOrderReceiptToken(orderNumber!, token) ||
      session?.role === "admin" ||
      (Boolean(session?.userId) && order?.userId === session?.userId));

  if (!order || !authorized) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-maroon-50 text-maroon-600">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="mt-4 font-serif text-3xl font-bold">
          {order ? "Verify Order Access" : "Order Reference Not Found"}
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          For your privacy, full order details require a valid checkout receipt token or phone verification on the Order Tracking page.
        </p>
        <Link
          href="/orders"
          className="mt-6 inline-flex h-11 items-center rounded-xl bg-maroon-600 px-6 text-sm font-bold text-white"
        >
          Go to Order Tracking →
        </Link>
      </div>
    );
  }

  const waText = [
    `Namaste R K & Sons! I have placed an order:`,
    `Order No: *${order.orderNumber}*`,
    `Name: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Items: ${order.items.map((i) => `${i.title} (${i.size}) x${i.quantity}`).join(", ")}`,
    `Total: ${formatINR(order.total)} (${order.paymentMethod === "cod" ? "COD - Tanda" : "Paid Online"})`,
    `Address: ${order.shippingAddress.line1}, ${order.shippingAddress.city} - ${order.shippingAddress.pincode}`,
  ].join("\n");

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <PurchaseTracker
        orderNumber={order.orderNumber}
        total={order.total}
        items={order.items}
      />
      <div className="rounded-3xl border border-ivory-300 bg-white p-6 sm:p-8 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-maroon-600 dark:text-gold-300">
            Order Confirmed
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
            Thank You, {order.customerName}!
          </h1>
          <p className="mt-2 text-sm text-ink-700 dark:text-ink-300">
            Your order <strong className="font-mono">{order.orderNumber}</strong> has been saved.
          </p>
        </div>

        <div className="mt-8 space-y-4 rounded-2xl border border-ivory-200 bg-ivory-50 p-5 text-sm dark:border-ink-700 dark:bg-[#292320]">
          <div className="flex flex-wrap justify-between gap-2">
            <span>
              <strong>Payment:</strong>{" "}
              {order.paymentMethod === "cod"
                ? "Cash on Delivery (Tanda)"
                : `Razorpay (${order.paymentStatus.toUpperCase()})`}
            </span>
            <span>
              <strong>Status:</strong>{" "}
              <span className="capitalize text-maroon-700 font-bold dark:text-gold-300">
                {order.orderStatus}
              </span>
            </span>
          </div>

          <div className="border-t border-ivory-300 pt-3 dark:border-ink-700">
            <p className="font-bold">Items Ordered:</p>
            <ul className="mt-2 space-y-1.5">
              {order.items.map((item, idx) => (
                <li key={idx} className="flex justify-between gap-2">
                  <span>
                    {item.title} ({item.color}, {item.size}) × {item.quantity}
                    {item.customNote ? (
                      <span className="block text-xs text-maroon-700 dark:text-gold-300">
                        Note: {item.customNote}
                      </span>
                    ) : null}
                  </span>
                  <span className="font-semibold">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-ivory-300 pt-3 space-y-1 dark:border-ink-700">
            <div className="flex justify-between font-bold text-base">
              <span>Total (Inclusive of Taxes)</span>
              <span className="text-maroon-700 dark:text-gold-300">
                {formatINR(order.total)}
              </span>
            </div>
            <p className="text-[11px] text-ink-500 dark:text-ink-300">
              Tax Breakdown (HSN 5208/5407 Textiles — 5% GST Incl.): Taxable{" "}
              {formatINR(Math.round(order.total / 1.05))} + GST{" "}
              {formatINR(order.total - Math.round(order.total / 1.05))}
            </p>
          </div>

          <div className="border-t border-ivory-300 pt-3 text-xs text-ink-600 dark:border-ink-700 dark:text-ink-300">
            <strong>Delivery To:</strong> {order.shippingAddress.line1},{" "}
            {order.shippingAddress.city}, {order.shippingAddress.state} —{" "}
            {order.shippingAddress.pincode}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row print:hidden">
          <a
            href={buildWhatsAppUrl(settings.whatsappPrimary, waText)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#15803D] px-5 text-sm font-bold text-white hover:bg-[#166534]"
          >
            <MessageCircle className="h-4 w-4" />
            Send Summary on WhatsApp
          </a>
          <PrintInvoiceButton />
          <Link
            href="/orders"
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-ivory-300 bg-ivory-50 px-5 text-sm font-bold text-ink-900 hover:bg-ivory-200 dark:border-ink-700 dark:bg-[#292320] dark:text-ivory-100"
          >
            <Package className="h-4 w-4" />
            Track Order
          </Link>
        </div>
      </div>
    </div>
  );
}
