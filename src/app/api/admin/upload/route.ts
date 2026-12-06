import { NextResponse } from "next/server";
import {
  checkRateLimit,
  detectImageExtension,
  getClientIp,
  getCurrentSession,
} from "@/lib/security";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  uploadVerifiedImageBuffer,
} from "@/lib/upload";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`admin-upload:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many uploads. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }
    const normalizedType = (file.type || "").toLowerCase().trim();
    if (!ALLOWED_UPLOAD_MIME_TYPES.has(normalizedType)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WebP images are allowed." },
        { status: 400 }
      );
    }
    if (file.size <= 0) {
      return NextResponse.json({ error: "Uploaded image file is empty." }, { status: 400 });
    }
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Image must be smaller than 4 MB." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const detectedExt = detectImageExtension(bytes);
    if (!detectedExt) {
      return NextResponse.json(
        { error: "Invalid image file signature. Upload a genuine JPG, PNG, or WebP file." },
        { status: 400 }
      );
    }

    const uploaded = await uploadVerifiedImageBuffer({
      bytes,
      detectedExt,
      folder: "products",
    });
    if (!uploaded.ok) {
      return NextResponse.json({ error: uploaded.error }, { status: 500 });
    }
    return NextResponse.json({ url: uploaded.url, provider: uploaded.provider });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Image upload failed";
    return NextResponse.json({ error: message || "Image upload failed" }, { status: 500 });
  }
}
