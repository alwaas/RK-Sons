import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  checkRateLimit,
  detectImageExtension,
  getClientIp,
} from "@/lib/security";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  uploadVerifiedImageBuffer,
} from "@/lib/upload";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`review-upload:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many photo uploads. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const orderNumber = String(formData.get("orderNumber") || "").trim();
    const phone = String(formData.get("phone") || "").replace(/\D/g, "").slice(-10);
    const productId = String(formData.get("productId") || "").trim();
    const file = formData.get("file");

    if (!orderNumber || phone.length !== 10 || !productId) {
      return NextResponse.json(
        { error: "Enter valid Order Number & 10-digit Phone before uploading review photos." },
        { status: 400 }
      );
    }

    const order = await db.getOrderByNumber(orderNumber);
    if (!order || order.customerPhone !== phone) {
      return NextResponse.json(
        { error: "Order number and mobile number do not match a verified R K & Sons order." },
        { status: 403 }
      );
    }

    if (
      order.orderStatus === "cancelled" ||
      order.orderStatus === "refunded" ||
      order.paymentStatus === "failed" ||
      !order.items.some((i) => i.productId === productId)
    ) {
      return NextResponse.json(
        { error: "Review photos can only be attached for active/delivered items in this order." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }
    const normalizedType = (file.type || "").toLowerCase().trim();
    if (!ALLOWED_UPLOAD_MIME_TYPES.has(normalizedType)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WebP images are allowed." },
        { status: 400 }
      );
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Review image must be between 1 byte and 4 MB." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const detectedExt = detectImageExtension(bytes);
    if (!detectedExt) {
      return NextResponse.json(
        { error: "Invalid image signature. Please select a valid JPG, PNG, or WebP photo." },
        { status: 400 }
      );
    }

    const uploaded = await uploadVerifiedImageBuffer({
      bytes,
      detectedExt,
      folder: "reviews",
    });
    if (!uploaded.ok) {
      return NextResponse.json({ error: uploaded.error }, { status: 500 });
    }

    return NextResponse.json({ url: uploaded.url, provider: uploaded.provider });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Review photo upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
