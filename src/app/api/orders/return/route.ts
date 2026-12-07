import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  getCurrentSession,
  sanitizeText,
} from "@/lib/security";
import { returnRequestSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`return-get:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const orderNumber = (searchParams.get("orderNumber") || "").trim();
  const phone = (searchParams.get("phone") || "").replace(/\D/g, "").slice(-10);

  if (!orderNumber) {
    return NextResponse.json({ requests: [] });
  }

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
      { error: "Matching 10-digit checkout mobile number required." },
      { status: 403 }
    );
  }

  const requests = await db.getReturnRequestsForOrder(order.orderNumber);
  return NextResponse.json({ requests });
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`return-post:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many return requests. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = returnRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid return details" },
        { status: 400 }
      );
    }

    const { orderNumber, phone, action, reason, details } = parsed.data;
    const order = await db.getOrderByNumber(orderNumber);
    if (!order || order.customerPhone !== phone) {
      return NextResponse.json(
        { error: "Order number and checkout mobile number do not match." },
        { status: 403 }
      );
    }

    if (order.orderStatus !== "delivered") {
      return NextResponse.json(
        {
          error: `Return or exchange is available only after delivery (current status: "${order.orderStatus}").`,
        },
        { status: 400 }
      );
    }

    const existing = await db.getReturnRequestsForOrder(order.orderNumber);
    const hasOpen = existing.some(
      (r) => r.status !== "rejected" && r.status !== "completed"
    );
    if (hasOpen) {
      return NextResponse.json(
        { error: "An active return or exchange request already exists for this order." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const created = await db.createReturnRequest({
      id: `ret-${crypto.randomUUID().slice(0, 8)}`,
      requestNumber: `RKS-RET-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      action,
      reason: sanitizeText(reason, 120),
      details: sanitizeText(details, 600),
      status: "requested",
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ request: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit return or exchange request right now." },
      { status: 500 }
    );
  }
}
