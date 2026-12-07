import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/db/supabase-client";
import { summarizeMonthlyGst } from "@/lib/gst";
import { getCurrentSession } from "@/lib/security";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const [
    products,
    categories,
    orders,
    coupons,
    banners,
    settings,
    queries,
    reviews,
    wholesaleInquiries,
    newsletter,
    returnRequests,
    productQuestions,
    stockNotifications,
  ] = await Promise.all([
    db.getProducts({ includeInactive: true }),
    db.getCategories(),
    db.getOrders(),
    db.getCoupons(),
    db.getBanners(),
    db.getSettings(),
    db.getQueries(),
    db.getAllReviews(),
    db.getWholesaleInquiries(),
    db.getNewsletterSubscribers(),
    db.getReturnRequests(),
    db.getAllProductQuestions(),
    db.getStockNotifications(),
  ]);

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== "cancelled" && o.orderStatus !== "refunded")
    .reduce((sum, o) => sum + o.total, 0);

  const pendingOrders = orders.filter(
    (o) => o.orderStatus === "pending" || o.orderStatus === "confirmed"
  ).length;

  const lowStockCount = products.filter((p) => p.isActive && p.stock <= 10).length;

  const cloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
  const serviceRoleConfigured = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  const razorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim()
  );

  return NextResponse.json({
    stats: {
      totalRevenue,
      totalOrders: orders.length,
      pendingOrders,
      activeProducts: products.filter((p) => p.isActive).length,
      lowStockCount,
      openQueries: queries.filter((q) => q.status === "new").length,
    },
    integrations: {
      supabaseConfigured: isSupabaseConfigured(),
      serviceRoleConfigured,
      cloudinaryConfigured,
      razorpayConfigured,
      razorpayWebhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET?.trim()),
      resendEmailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
      ga4Configured: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()),
      metaPixelConfigured: Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim()),
      sessionSecretConfigured: Boolean(process.env.SESSION_SECRET?.trim()),
      storageProvider: cloudinaryConfigured
        ? "cloudinary"
        : isSupabaseConfigured() && serviceRoleConfigured
          ? "supabase-storage"
          : "local",
    },
    products,
    categories,
    orders,
    coupons,
    banners,
    settings,
    queries,
    reviews,
    wholesaleInquiries,
    newsletter,
    returnRequests,
    productQuestions,
    stockNotifications,
    gstSummary: summarizeMonthlyGst(orders),
  });
}
