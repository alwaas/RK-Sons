import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { db } from "@/lib/db";
import { DEFAULT_OG_IMAGE, getSiteUrl } from "@/lib/seo";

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
  const siteUrl = getSiteUrl();
  const primaryImg = product.images[0] || DEFAULT_OG_IMAGE;
  const socialImg = primaryImg.endsWith(".svg")
    ? DEFAULT_OG_IMAGE
    : primaryImg;
  const pageUrl = `${siteUrl}/products/${product.slug}`;

  return {
    title: `${product.title} — ${product.fabric}`,
    description: `${product.shortDescription} Price ₹${product.price} at R K & Sons, Tanda.`,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "R K & Sons",
      url: pageUrl,
      title: `${product.title} (₹${product.price}) | R K & Sons`,
      description: product.shortDescription,
      images: [
        {
          url: socialImg,
          width: 900,
          height: 1200,
          alt: `${product.title} — ${product.fabric}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.title} — ₹${product.price}`,
      description: product.shortDescription,
      images: [socialImg],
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

  const [initialReviews, initialQuestions] = await Promise.all([
    db.getProductReviews(product.id),
    db.getProductQuestions(product.id),
  ]);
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

  const siteUrl = getSiteUrl();
  const avgRating =
    initialReviews.length > 0
      ? Number(
          (
            initialReviews.reduce((s, r) => s + r.rating, 0) /
            initialReviews.length
          ).toFixed(1)
        )
      : undefined;

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    image: product.images.map((img) =>
      img.startsWith("http") ? img : `${siteUrl}${img}`
    ),
    description: product.shortDescription,
    sku: product.sku,
    category: product.categoryName,
    material: product.fabric,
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
      seller: { "@type": "Organization", name: "R K & Sons" },
    },
    ...(avgRating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avgRating,
            reviewCount: initialReviews.length,
          },
          review: initialReviews.slice(0, 3).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.reviewerName },
            datePublished: r.createdAt.slice(0, 10),
            reviewBody: r.comment,
            name: r.title,
            reviewRating: {
              "@type": "Rating",
              ratingValue: r.rating,
              bestRating: 5,
            },
          })),
        }
      : {}),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: product.categoryName,
        item: `${siteUrl}/${product.categorySlug}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.title,
        item: `${siteUrl}/products/${product.slug}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ProductDetailClient
        product={product}
        relatedProducts={relatedProducts}
        allProducts={allProducts}
        pairWithProduct={pairWithProduct}
        initialReviews={initialReviews}
        initialQuestions={initialQuestions}
      />
    </>
  );
}
