import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/security";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WebP images are allowed." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be smaller than 4 MB." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());

    // Upload to Cloudinary if configured
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (cloudName && apiKey && apiSecret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = crypto
        .createHash("sha1")
        .update(`folder=rk-and-sons&timestamp=${timestamp}${apiSecret}`)
        .digest("hex");

      const uploadBody = new FormData();
      uploadBody.append("file", new Blob([bytes], { type: file.type }), file.name);
      uploadBody.append("folder", "rk-and-sons");
      uploadBody.append("timestamp", String(timestamp));
      uploadBody.append("api_key", apiKey);
      uploadBody.append("signature", signature);

      const cldRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: uploadBody }
      );
      if (cldRes.ok) {
        const cldJson = await cldRes.json();
        return NextResponse.json({ url: cldJson.secure_url, provider: "cloudinary" });
      }
    }

    // Local fallback inside public/uploads/
    const ext = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "") || "png";
    const filename = `prod-${Date.now()}-${crypto.randomBytes(3).toString("hex")}.${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, filename), bytes);

    return NextResponse.json({ url: `/uploads/${filename}`, provider: "local" });
  } catch {
    return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
  }
}
