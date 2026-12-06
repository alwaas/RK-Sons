import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";
import { checkRateLimit, getClientIp, safeHttpUrl, sanitizeText } from "@/lib/security";
import { reviewInputSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = (searchParams.get("productId") || "").trim();
  if (!productId) {
    return NextResponse.json({ reviews: [] });
  }
  const reviews = await db.getProductReviews(productId);
  return NextResponse.json({ reviews });
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`review:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many review submissions. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = reviewInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review details" },
        { status: 400 }
      );
    }

    const { productId, orderNumber, phone, rating, title, comment, photos } =
      parsed.data;
    const order = await db.getOrderByNumber(orderNumber);

    if (!order || order.customerPhone !== phone) {
      return NextResponse.json(
        {
          error:
            "Order number and mobile number do not match a verified R K & Sons order.",
        },
        { status: 403 }
      );
    }

    if (
      order.orderStatus === "cancelled" ||
      order.orderStatus === "refunded" ||
      order.paymentStatus === "failed"
    ) {
      return NextResponse.json(
        { error: "Reviews can only be submitted for active or delivered orders." },
        { status: 400 }
      );
    }

    const boughtProduct = order.items.some((i) => i.productId === productId);
    if (!boughtProduct) {
      return NextResponse.json(
        { error: "This product was not part of that order number." },
        { status: 400 }
      );
    }

    const existing = await db.getAllReviews();
    const alreadyReviewed = existing.some(
      (r) =>
        r.productId === productId &&
        r.orderNumber.toUpperCase() === order.orderNumber.toUpperCase()
    );
    if (alreadyReviewed) {
      return NextResponse.json(
        { error: "You have already submitted a review for this order item." },
        { status: 400 }
      );
    }

    const cleanPhotos = (photos || [])
      .map((item) => {
        const trimmed = item.trim();
        if (trimmed.startsWith("/uploads/reviews/")) return trimmed;
        return safeHttpUrl(trimmed);
      })
      .filter((item): item is string => Boolean(item))
      .slice(0, 2);

    const hasPhotos = cleanPhotos.length > 0;
    const product = await db.getProductById(productId);
    const saved = await db.submitReview({
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId,
      orderNumber: order.orderNumber,
      reviewerName: order.customerName,
      rating,
      title: sanitizeText(title, 100),
      comment: sanitizeText(comment, 600),
      photos: cleanPhotos,
      isVerifiedPurchase: true,
      isApproved: !hasPhotos,
      createdAt: new Date().toISOString(),
    });

    revalidateStorefront(product?.slug);
    return NextResponse.json(
      { review: saved, requiresModeration: hasPhotos },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit review right now." },
      { status: 500 }
    );
  }
}

