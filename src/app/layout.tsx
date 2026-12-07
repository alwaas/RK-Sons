import type { Metadata, Viewport } from "next";
import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-700.css";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { StoreProvider } from "@/components/StoreProvider";
import { WhatsAppConcierge } from "@/components/WhatsAppConcierge";
import { STORE_INFO } from "@/lib/constants";
import { db } from "@/lib/db";
import { DEFAULT_OG_IMAGE, getSiteUrl } from "@/lib/seo";
import "./globals.css";

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6B1D2F",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "R K & Sons | Pure Cotton Suits, Men's Wear & Bedsheets — Tanda, U.P.",
    template: "%s | R K & Sons",
  },
  description:
    "Shop pure cotton & rayon unstitched suits, men's formal pants, shirts, kurta-pajama sets, and cotton bedsheets from R K & Sons, Tanda (Ambedkar Nagar, U.P.). Free Pan-India shipping above ₹999.",
  keywords: [
    "R K & Sons Tanda",
    "unstitched cotton suit material",
    "unstitched rayon suit material",
    "mens kurta pajama Tanda",
    "mens cotton shirts",
    "mens trouser cloth",
    "cotton bedsheets India",
    "Ambedkar Nagar clothing store",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "R K & Sons",
    title: "R K & Sons | Pure Fabrics & Trusted Ethnic Wear — Tanda, U.P.",
    description:
      "Pure cotton & rayon unstitched suits, men's shirts, pants, kurta-pajama & cotton bedsheets. Free shipping ₹999+, COD in Tanda (224190) & Wholesale (8–50 Mtr).",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "R K & Sons — Pure Cotton Suits, Men's Wear & Wholesale Fabrics (Tanda, U.P.)",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "R K & Sons | Pure Fabrics & Trusted Ethnic Wear",
    description:
      "Shop Men's Wear, Unstitched Cotton & Rayon Suits, Bedsheets & Wholesale Fabrics (8–50 Mtr) from Tanda, U.P.",
    images: [DEFAULT_OG_IMAGE],
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GSC_VERIFICATION || undefined,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, products] = await Promise.all([
    db.getSettings(),
    db.getProducts(),
  ]);

  const searchItems = products.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    price: p.price,
    fabric: p.fabric,
    categoryName: p.categoryName,
    image: p.images[0] || "/images/products/cotton-suit-jaipur.jpg",
  }));

  const upsellProducts = [...products]
    .filter((p) => p.isActive && p.stock > 0 && p.price <= 899)
    .sort((a, b) => a.price - b.price)
    .slice(0, 4)
    .map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      sku: p.sku,
      image: p.images[0] || "/images/products/cotton-suit-jaipur.jpg",
      price: p.price,
      mrp: p.mrp,
      fabric: p.fabric,
      department: p.department,
      defaultSize: p.sizes[0] || "Free Size",
      defaultColor: p.variants[0]?.colorName || "Default",
    }));

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: STORE_INFO.brandName,
    url: siteUrl,
    image: `${siteUrl}${DEFAULT_OG_IMAGE}`,
    priceRange: "₹₹",
    telephone: `+91-${STORE_INFO.phoneMen}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Chintaura Mubarakpur Road, Tanda",
      addressLocality: "Ambedkar Nagar",
      addressRegion: "UP",
      postalCode: "224190",
      addressCountry: "IN",
    },
    openingHours: "Mo-Su 09:30-20:30",
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: STORE_INFO.brandName,
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/shop?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen font-sans selection:bg-maroon-600 selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <StoreProvider initialSettings={settings}>
          <div className="flex min-h-screen w-full flex-col overflow-x-clip">
            <Header searchItems={searchItems} />
            <main className="min-w-0 flex-1 overflow-x-clip">{children}</main>
            <Footer />
            <MobileBottomNav />
            <WhatsAppConcierge />
            <CartDrawer upsellProducts={upsellProducts} />
          </div>
        </StoreProvider>
        <AnalyticsScripts />
      </body>
    </html>
  );
}
