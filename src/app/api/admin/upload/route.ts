import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/db/supabase-client";
import {
  checkRateLimit,
  detectImageExtension,
  getClientIp,
  getCurrentSession,
} from "@/lib/security";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  buildUploadFilename,
  getUploadBucketName,
  isReadOnlyServerlessEnv,
  MAX_IMAGE_UPLOAD_BYTES,
  mimeTypeForImageExt,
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

    const contentType = mimeTypeForImageExt(detectedExt);
    const filename = buildUploadFilename(detectedExt);
    const providerErrors: string[] = [];

    // 1. Upload to Cloudinary if configured
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (cloudName && apiKey && apiSecret) {
      try {
        const timestamp = Math.floor(Date.now() / 1000);
        const signature = crypto
          .createHash("sha1")
          .update(`folder=rk-and-sons&timestamp=${timestamp}${apiSecret}`)
          .digest("hex");

        const uploadBody = new FormData();
        uploadBody.append("file", new Blob([bytes], { type: contentType }), filename);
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
          if (cldJson?.secure_url) {
            return NextResponse.json({
              url: cldJson.secure_url,
              provider: "cloudinary",
            });
          }
        }
        providerErrors.push(`Cloudinary HTTP ${cldRes.status}`);
      } catch (err) {
        providerErrors.push(
          `Cloudinary error: ${err instanceof Error ? err.message : "request failed"}`
        );
      }
    }

    // 2. Upload to Supabase Storage when configured (works seamlessly on Vercel)
    if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const bucket = getUploadBucketName();
        const objectPath = `products/${filename}`;

        let { error: uploadError } = await sb.storage
          .from(bucket)
          .upload(objectPath, bytes, {
            contentType,
            cacheControl: "31536000",
            upsert: false,
          });

        if (uploadError && /not\s*found|does\s*not\s*exist/i.test(uploadError.message)) {
          const { error: createErr } = await sb.storage.createBucket(bucket, {
            public: true,
            fileSizeLimit: MAX_IMAGE_UPLOAD_BYTES,
            allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
          });
          if (!createErr || /already\s*exists/i.test(createErr.message)) {
            const retry = await sb.storage
              .from(bucket)
              .upload(objectPath, bytes, {
                contentType,
                cacheControl: "31536000",
                upsert: false,
              });
            uploadError = retry.error;
          } else {
            providerErrors.push(`Supabase bucket creation failed: ${createErr.message}`);
          }
        }

        if (!uploadError) {
          const { data: publicUrlData } = sb.storage
            .from(bucket)
            .getPublicUrl(objectPath);
          if (publicUrlData?.publicUrl) {
            return NextResponse.json({
              url: publicUrlData.publicUrl,
              provider: "supabase-storage",
            });
          }
        } else {
          providerErrors.push(`Supabase Storage: ${uploadError.message}`);
        }
      }
    }

    // 3. Local filesystem fallback only in non-serverless local dev
    if (isReadOnlyServerlessEnv()) {
      const detail =
        providerErrors.length > 0
          ? providerErrors.join("; ")
          : "Configure SUPABASE_SERVICE_ROLE_KEY or Cloudinary credentials on Vercel.";
      return NextResponse.json(
        { error: `Image upload failed on server: ${detail}` },
        { status: 500 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, filename), bytes);

    return NextResponse.json({ url: `/uploads/${filename}`, provider: "local" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Image upload failed";
    return NextResponse.json({ error: message || "Image upload failed" }, { status: 500 });
  }
}
