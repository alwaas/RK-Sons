import crypto from "node:crypto";
import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { db } from "@/lib/db";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { calculateCartTotals, isCodAvailableForPincode } from "@/lib/pricing";
import { revalidateStorefront } from "@/lib/revalidate";
import {
  checkRateLimit,
  getClientIp,
  getCurrentSession,
  sanitizeText,
  signOrderReceiptToken,
} from "@/lib/security";
import { createOrderSchema } from "@/lib/validation";
import { InsufficientStockError } from "@/lib/stock";
import type { CartItem, Order } from "@/types/store";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`checkout:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many checkout attempts. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const raw = await request.json();
    const parsed = createOrderSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid checkout details",
        },
        { status: 400 }
      );
    }

    const { shippingAddress, items, couponCode, paymentMethod, notes, idempotencyKey } =
      parsed.data;

    // Prevent duplicate orders on accidental double-submit
    const existingOrder = await db.getOrderByIdempotencyKey(idempotencyKey);
    if (existingOrder) {
      return NextResponse.json({
        order: existingOrder,
        receiptToken: signOrderReceiptToken(existingOrder.orderNumber),
        paymentMode:
          existingOrder.paymentMethod === "cod" ? "cod" : "already_created",
      });
    }

    const [settings, products, session] = await Promise.all([
      db.getSettings(),
      db.getProducts({ includeInactive: false }),
      getCurrentSession(),
    ]);

    // Enforce COD Tanda-only rule server-side
    if (
      paymentMethod === "cod" &&
      !isCodAvailableForPincode(shippingAddress.pincode, settings)
    ) {
      return NextResponse.json(
        {
          error: `Cash on Delivery is available only in Tanda area (${settings.codAllowedPincodes.join(", ")}). Please select Online Payment (Razorpay).`,
        },
        { status: 400 }
      );
    }

    // Recompute items & prices authoritatively from database
    const verifiedItems: CartItem[] = [];
    for (const reqItem of items) {
      const product = products.find((p) => p.id === reqItem.productId);
      if (!product) {
        return NextResponse.json(
          { error: "One or more products in your cart are unavailable." },
          { status: 400 }
        );
      }
      if (product.stock < reqItem.quantity) {
        return NextResponse.json(
          {
            error: `Insufficient stock for "${product.title}". Available: ${product.stock}`,
          },
          { status: 400 }
        );
      }
      const variant = product.variants.find(
        (v) => v.colorName === reqItem.color
      );
      if (variant && variant.stock < reqItem.quantity) {
        return NextResponse.json(
          {
            error: `Insufficient stock for "${product.title}" (${variant.colorName}). Available: ${variant.stock}`,
          },
          { status: 400 }
        );
      }
      verifiedItems.push({
        productId: product.id,
        slug: product.slug,
        title: product.title,
        sku: `${product.sku}-${variant?.skuSuffix || "STD"}`,
        image: product.images[0] || "/images/products/cotton-suit-jaipur.svg",
        price: product.price,
        mrp: product.mrp,
        fabric: product.fabric,
        size: sanitizeText(reqItem.size, 80),
        color: sanitizeText(reqItem.color, 60),
        quantity: reqItem.quantity,
        department: product.department,
        customNote: reqItem.customNote
          ? sanitizeText(reqItem.customNote, 120)
          : undefined,
      });
    }

    const coupon = couponCode ? await db.getCouponByCode(couponCode) : null;
    const totals = calculateCartTotals(verifiedItems, settings, {
      coupon,
      paymentMethod,
    });

    const orderNumber = `RKS-${new Date().getFullYear()}-${crypto
      .randomInt(100000, 999999)}`;

    let razorpayOrderId: string | undefined;
    let razorpayMode: "live_or_test_api" | "simulated_test" = "simulated_test";

    if (paymentMethod === "razorpay") {
      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (keyId && keySecret) {
        const rz = new Razorpay({ key_id: keyId, key_secret: keySecret });
        const rzOrder = await rz.orders.create({
          amount: totals.total * 100,
          currency: "INR",
          receipt: orderNumber,
        });
        razorpayOrderId = rzOrder.id;
        razorpayMode = "live_or_test_api";
      } else {
        razorpayOrderId = `order_sim_${crypto.randomBytes(6).toString("hex")}`;
      }
    }

    const now = new Date().toISOString();
    const order: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
      userId: session?.userId,
      customerName: sanitizeText(shippingAddress.fullName, 80),
      customerPhone: shippingAddress.phone,
      customerEmail: shippingAddress.email
        ? sanitizeText(shippingAddress.email, 120)
        : undefined,
      shippingAddress: {
        ...shippingAddress,
        fullName: sanitizeText(shippingAddress.fullName, 80),
        line1: sanitizeText(shippingAddress.line1, 160),
        line2: shippingAddress.line2 ? sanitizeText(shippingAddress.line2, 120) : "",
        landmark: shippingAddress.landmark
          ? sanitizeText(shippingAddress.landmark, 100)
          : "",
        city: sanitizeText(shippingAddress.city, 60),
        state: sanitizeText(shippingAddress.state, 60),
      },
      items: verifiedItems,
      subtotal: totals.subtotal,
      shippingFee: totals.shippingFee,
      codFee: totals.codFee,
      discountAmount: totals.discountAmount,
      total: totals.total,
      couponCode: totals.discountAmount > 0 && coupon ? coupon.code : undefined,
      paymentMethod,
      paymentStatus: paymentMethod === "cod" ? "cod_pending" : "pending",
      razorpayOrderId,
      orderStatus: paymentMethod === "cod" ? "confirmed" : "pending",
      notes: notes ? sanitizeText(notes, 300) : undefined,
      idempotencyKey,
      createdAt: now,
      updatedAt: now,
    };

    const created = await db.createOrder(order);
    revalidateStorefront();

    if (paymentMethod === "cod") {
      await sendOrderConfirmationEmail(created);
    }

    return NextResponse.json({
      order: created,
      receiptToken: signOrderReceiptToken(created.orderNumber),
      razorpayMode,
      razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || null,
    });
  } catch (err) {
    if (err instanceof InsufficientStockError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("Order creation failed:", err);
    return NextResponse.json(
      { error: "Unable to create order. Please try again." },
      { status: 500 }
    );
  }
}
