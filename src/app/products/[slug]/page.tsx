import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { db } from "@/lib/db";

export const revalidate = 60;

export async function generateStaticParams() {
  const products = await db.getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await db.getProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found" };
  }
  return {
    title: `${product.title} — ${product.fabric}`,
    description: product.shortDescription,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.title,
      description: product.shortDescription,
      images: product.images[0] ? [{ url: product.images[0] }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, allProducts] = await Promise.all([
    db.getProductBySlug(slug),
    db.getProducts(),
  ]);

  if (!product || !product.isActive) {
    notFound();
  }

  const initialReviews = await db.getProductReviews(product.id);
  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
    .slice(0, 4);
  const pairWithProduct =
    allProducts.find(
      (p) =>
        p.id !== product.id &&
        p.department === product.department &&
        p.categorySlug !== product.categorySlug
    ) ||
    allProducts.find((p) => p.id !== product.id && p.categorySlug !== product.categorySlug) ||
    null;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://rkandsons.in";
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    image: product.images.map((img) =>
      img.startsWith("http") ? img : `${siteUrl}${img}`
    ),
    description: product.shortDescription,
    sku: product.sku,
    brand: { "@type": "Brand", name: "R K & Sons" },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${product.slug}`,
      priceCurrency: "INR",
      price: product.price,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <ProductDetailClient
        product={product}
        relatedProducts={relatedProducts}
        allProducts={allProducts}
        pairWithProduct={pairWithProduct}
        initialReviews={initialReviews}
      />
    </>
  );
}
