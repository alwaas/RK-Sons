import crypto from "node:crypto";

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

export function buildUploadFilename(ext: "jpg" | "png" | "webp"): string {
  return `prod-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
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

