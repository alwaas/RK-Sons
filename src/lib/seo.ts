import type { Metadata } from "next";

export function getSiteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;

  const prodVercel = (process.env.VERCEL_PROJECT_PRODUCTION_URL || "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
  if (prodVercel) return `https://${prodVercel}`;

  const previewVercel = (process.env.VERCEL_URL || "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
  if (previewVercel) return `https://${previewVercel}`;

  return "https://rk-sons-tanda.vercel.app";
}

export const DEFAULT_OG_IMAGE = "/images/og-preview.jpg";

export function buildPageMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  keywords,
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  keywords?: string[];
  noIndex?: boolean;
}): Metadata {
  const siteUrl = getSiteUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const fullUrl = normalizedPath === "/" ? siteUrl : `${siteUrl}${normalizedPath}`;
  const ogTitle = title.includes("R K & Sons") ? title : `${title} | R K & Sons`;

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: { canonical: normalizedPath },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: fullUrl,
      siteName: "R K & Sons",
      title: ogTitle,
      description,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: ogTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: [image],
    },
  };
}
