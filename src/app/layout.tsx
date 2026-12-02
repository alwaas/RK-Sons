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
import { STORE_INFO } from "@/lib/constants";
import { db } from "@/lib/db";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://rkandsons.in";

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
    title: "R K & Sons | Indian Ethnic & Casual Clothing Store — Tanda, U.P.",
    description:
      "Quality cotton & rayon unstitched suits, men's shirts, pants, kurta-pajama & cotton bedsheets. Pan-India delivery + COD in Tanda (224190).",
    images: [{ url: "/images/hero-banner.jpg", width: 1200, height: 675, alt: "R K & Sons Fabrics" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "R K & Sons | Pure Fabrics & Trusted Ethnic Wear",
    description: "Shop Men's Wear, Unstitched Suits & Cotton Bedsheets from Tanda, U.P.",
    images: ["/images/hero-banner.jpg"],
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
    image: p.images[0] || "/images/products/cotton-suit-jaipur.svg",
  }));

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: STORE_INFO.brandName,
    url: siteUrl,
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
            <CartDrawer />
          </div>
        </StoreProvider>
        <AnalyticsScripts />
      </body>
    </html>
  );
}
