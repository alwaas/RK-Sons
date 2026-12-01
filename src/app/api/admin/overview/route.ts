import { NextResponse } from "next/server";
import { db } from "@/lib/db";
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
  ]);

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== "cancelled" && o.orderStatus !== "refunded")
    .reduce((sum, o) => sum + o.total, 0);

  const pendingOrders = orders.filter(
    (o) => o.orderStatus === "pending" || o.orderStatus === "confirmed"
  ).length;

  const lowStockCount = products.filter((p) => p.isActive && p.stock <= 10).length;

  return NextResponse.json({
    stats: {
      totalRevenue,
      totalOrders: orders.length,
      pendingOrders,
      activeProducts: products.filter((p) => p.isActive).length,
      lowStockCount,
      openQueries: queries.filter((q) => q.status === "new").length,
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
  });
}
