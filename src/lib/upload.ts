import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/db/supabase-client";

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "",
]);

export const MAX_IMAGE_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (fits within Vercel 4.5 MB limit)

export function mimeTypeForImageExt(ext: "jpg" | "png" | "webp"): string {
  switch (ext) {
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "jpg":
    default:
      return "image/jpeg";
  }
}

export function buildUploadFilename(ext: "jpg" | "png" | "webp", prefix = "prod"): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
}

export function isReadOnlyServerlessEnv(
  env: Record<string, string | undefined> = process.env
): boolean {
  return Boolean(env.VERCEL || env.VERCEL_ENV || env.AWS_LAMBDA_FUNCTION_NAME);
}

export function getUploadBucketName(
  env: Record<string, string | undefined> = process.env
): string {
  return (env.SUPABASE_STORAGE_BUCKET || "product-images").trim() || "product-images";
}

export async function uploadVerifiedImageBuffer({
  bytes,
  detectedExt,
  folder = "products",
}: {
  bytes: Buffer;
  detectedExt: "jpg" | "png" | "webp";
  folder?: "products" | "reviews";
}): Promise<
  | { ok: true; url: string; provider: "cloudinary" | "supabase-storage" | "local" }
  | { ok: false; error: string }
> {
  const contentType = mimeTypeForImageExt(detectedExt);
  const prefix = folder === "reviews" ? "rev" : "prod";
  const filename = buildUploadFilename(detectedExt, prefix);
  const providerErrors: string[] = [];

  // 1. Cloudinary if configured
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (cloudName && apiKey && apiSecret) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const cldFolder = folder === "reviews" ? "rk-and-sons/reviews" : "rk-and-sons";
      const signature = crypto
        .createHash("sha1")
        .update(`folder=${cldFolder}&timestamp=${timestamp}${apiSecret}`)
        .digest("hex");

      const uploadBody = new FormData();
      uploadBody.append("file", new Blob([new Uint8Array(bytes)], { type: contentType }), filename);
      uploadBody.append("folder", cldFolder);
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
          return { ok: true, url: cldJson.secure_url, provider: "cloudinary" };
        }
      }
      providerErrors.push(`Cloudinary HTTP ${cldRes.status}`);
    } catch (err) {
      providerErrors.push(
        `Cloudinary error: ${err instanceof Error ? err.message : "request failed"}`
      );
    }
  }

  // 2. Supabase Storage when configured
  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const sb = getSupabaseAdmin();
    if (sb) {
      const bucket = getUploadBucketName();
      const objectPath = `${folder}/${filename}`;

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
          return {
            ok: true,
            url: publicUrlData.publicUrl,
            provider: "supabase-storage",
          };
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
    return { ok: false, error: `Image upload failed on server: ${detail}` };
  }

  const subDir = folder === "reviews" ? "reviews" : "";
  const uploadDir = subDir
    ? path.join(process.cwd(), "public", "uploads", subDir)
    : path.join(process.cwd(), "public", "uploads");
  fs.mkdirSync(uploadDir, { recursive: true });
  fs.writeFileSync(path.join(uploadDir, filename), bytes);
  const relUrl = subDir ? `/uploads/${subDir}/${filename}` : `/uploads/${filename}`;
  return { ok: true, url: relUrl, provider: "local" };
}
