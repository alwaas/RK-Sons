import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SEED_CATEGORIES, SEED_COUPONS, SEED_ORDERS, SEED_PRODUCTS, SEED_REVIEWS } from "@/data/seed";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import { InsufficientStockError } from "@/lib/stock";
import { signSessionToken } from "@/lib/security";
import type { Order } from "@/types/store";

const { mockState, mockDb } = vi.hoisted(() => {
  const state: { cookies: Record<string, string> } = { cookies: {} };
  return {
    mockState: state,
    mockDb: {
      getSettings: vi.fn(),
      getCoupons: vi.fn(),
      getCouponByCode: vi.fn(),
      getProducts: vi.fn(),
      getCategories: vi.fn(),
      getProductById: vi.fn(),
      upsertProduct: vi.fn(),
      syncSeedCatalog: vi.fn(),
      getOrders: vi.fn(),
      getOrderByNumber: vi.fn(),
      getOrderByIdempotencyKey: vi.fn(),
      getOrderByRazorpayOrderId: vi.fn(),
      getOrdersForUser: vi.fn(),
      createOrder: vi.fn(),
      updateOrderStatus: vi.fn(),
      getUserById: vi.fn(),
      updateUserProfile: vi.fn(),
      setDefaultUserAddress: vi.fn(),
      getBanners: vi.fn(),
      getQueries: vi.fn(),
      getAllReviews: vi.fn(),
      getProductReviews: vi.fn(),
      submitReview: vi.fn(),
      getWholesaleInquiries: vi.fn(),
      getWholesaleInquiryByNumber: vi.fn(),
      createWholesaleInquiry: vi.fn(),
      getNewsletterSubscribers: vi.fn(),
      getReturnRequests: vi.fn(),
      getReturnRequestsForOrder: vi.fn(),
      createReturnRequest: vi.fn(),
      updateReturnRequest: vi.fn(),
      deleteReturnRequest: vi.fn(),
      getProductQuestions: vi.fn(),
      getAllProductQuestions: vi.fn(),
      submitProductQuestion: vi.fn(),
      answerProductQuestion: vi.fn(),
      deleteProductQuestion: vi.fn(),
      getStockNotifications: vi.fn(),
      addStockNotification: vi.fn(),
      updateStockNotificationStatus: vi.fn(),
      deleteStockNotification: vi.fn(),
    },
  };
});

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      mockState.cookies[name] ? { name, value: mockState.cookies[name] } : undefined,
    set: vi.fn(),
    delete: vi.fn(),
  }),
  headers: async () => new Headers(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: mockDb,
}));

vi.mock("@/lib/upload", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/upload")>();
  return {
    ...actual,
    uploadVerifiedImageBuffer: vi.fn(async ({ folder }: { folder: string }) => ({
      ok: true,
      url: `/uploads/${folder}/mock-img.png`,
      provider: "cloudinary",
    })),
  };
});

import manifest from "@/app/manifest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { PATCH as patchDefaultAddress } from "@/app/api/account/addresses/route";
import { PATCH as patchProfile } from "@/app/api/account/profile/route";
import { GET as exportGstCsv } from "@/app/api/admin/gst/export/route";
import { PATCH as patchAdminOrder } from "@/app/api/admin/orders/route";
import { GET as getAdminOverview } from "@/app/api/admin/overview/route";
import { POST as syncProducts } from "@/app/api/admin/products/sync/route";
import { PATCH as patchAdminQuestion } from "@/app/api/admin/questions/route";
import { PATCH as patchAdminReturn } from "@/app/api/admin/returns/route";
import { PATCH as patchAdminStockAlert } from "@/app/api/admin/stock-alerts/route";
import { GET as getCoupons, POST as validateCoupon } from "@/app/api/coupons/validate/route";
import { GET as getFeedXml } from "@/app/api/feed.xml/route";
import { GET as getHealth } from "@/app/api/health/route";
import { POST as cancelOrder } from "@/app/api/orders/cancel/route";
import { GET as getReturns, POST as createReturn } from "@/app/api/orders/return/route";
import { POST as createOrder } from "@/app/api/orders/route";
import { GET as trackOrder } from "@/app/api/orders/track/route";
import { POST as verifyOrder } from "@/app/api/orders/verify/route";
import { GET as checkPincode } from "@/app/api/pincode/route";
import { POST as notifyStock } from "@/app/api/products/notify/route";
import { GET as getProductQuestions, POST as postProductQuestion } from "@/app/api/products/questions/route";
import { GET as getProducts, POST as createProduct } from "@/app/api/products/route";
import { GET as getReviews, POST as postReview } from "@/app/api/reviews/route";
import { POST as uploadReviewPhoto } from "@/app/api/reviews/upload/route";
import { POST as razorpayWebhook } from "@/app/api/webhooks/razorpay/route";
import { GET as getWholesale, POST as createWholesale } from "@/app/api/wholesale/route";

function setSessionRole(role: "admin" | "customer" | null) {
  if (!role) {
    mockState.cookies = {};
    return;
  }
  mockState.cookies = {
    rk_session: signSessionToken({
      userId: role === "admin" ? "admin-1" : "cust-1",
      email: role === "admin" ? "admin@rkandsons.in" : "buyer@rkandsons.in",
      fullName: role === "admin" ? "R K & Sons Admin" : "Ramesh Gupta",
      role,
    }),
  };
}

let ipCounter = 1;
function jsonReq(url: string, method: string, body?: unknown, extraHeaders?: Record<string, string>) {
  const ip = `10.10.${Math.floor(ipCounter / 250)}.${(ipCounter++ % 250) + 1}`;
  return new Request(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
      ...extraHeaders,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

describe("Whole-Website API Route Handlers & SEO Outputs", () => {
  beforeEach(() => {
    setSessionRole(null);
    vi.clearAllMocks();
    mockDb.getSettings.mockResolvedValue(DEFAULT_STORE_SETTINGS);
    mockDb.getCoupons.mockResolvedValue(SEED_COUPONS);
    mockDb.getCouponByCode.mockImplementation(
      async (code: string) =>
        SEED_COUPONS.find((c) => c.code.toUpperCase() === code.toUpperCase()) || null
    );
    mockDb.getProducts.mockResolvedValue(SEED_PRODUCTS);
    mockDb.getCategories.mockResolvedValue(SEED_CATEGORIES);
    mockDb.getProductById.mockImplementation(
      async (id: string) => SEED_PRODUCTS.find((p) => p.id === id) || null
    );
    mockDb.upsertProduct.mockImplementation(async (input: Record<string, unknown>) => ({
      ...SEED_PRODUCTS[0],
      ...input,
      id: "prod-new",
      categoryName: "Women's Unstitched Cotton Suits",
      department: "women",
      createdAt: new Date().toISOString(),
    }));
    mockDb.syncSeedCatalog.mockResolvedValue({
      insertedProducts: 13,
      insertedCategories: 0,
      insertedReviews: 14,
      totalProducts: 14,
    });
    mockDb.getOrders.mockResolvedValue(SEED_ORDERS);
    mockDb.getOrderByNumber.mockImplementation(
      async (num: string) =>
        SEED_ORDERS.find((o) => o.orderNumber.toUpperCase() === num.toUpperCase()) || null
    );
    mockDb.getOrderByIdempotencyKey.mockResolvedValue(null);
    mockDb.getOrderByRazorpayOrderId.mockResolvedValue(null);
    mockDb.getOrdersForUser.mockResolvedValue(SEED_ORDERS);
    mockDb.createOrder.mockImplementation(async (order: Order) => order);
    mockDb.updateOrderStatus.mockImplementation(async (id: string, patch: Partial<Order>) => ({
      ...SEED_ORDERS[0],
      id,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
    mockDb.getUserById.mockImplementation(async (userId: string) => ({
      id: userId,
      email: "buyer@rkandsons.in",
      fullName: "Ramesh Gupta",
      phone: "9839012345",
      businessName: "Gupta Vastra Kendra",
      gstin: "09AAACH7409R1Z2",
      role: "customer" as const,
      addresses: [
        {
          id: "addr-1",
          label: "Shop",
          fullName: "Ramesh Gupta",
          phone: "9839012345",
          line1: "Chintaura Road",
          city: "Tanda",
          state: "Uttar Pradesh",
          pincode: "224190",
          isDefault: true,
        },
      ],
      wishlist: [],
      cart: [],
      createdAt: new Date().toISOString(),
    }));
    mockDb.updateUserProfile.mockImplementation(
      async (userId: string, patch: Record<string, unknown>) => ({
        id: userId,
        email: "buyer@rkandsons.in",
        fullName: String(patch.fullName || "Ramesh Gupta"),
        phone: String(patch.phone || "9839012345"),
        businessName: String(patch.businessName || ""),
        gstin: String(patch.gstin || ""),
        role: "customer" as const,
        addresses: [],
        wishlist: [],
        cart: [],
        createdAt: new Date().toISOString(),
      })
    );
    mockDb.setDefaultUserAddress.mockResolvedValue(true);
    mockDb.getBanners.mockResolvedValue([]);
    mockDb.getQueries.mockResolvedValue([]);
    mockDb.getAllReviews.mockResolvedValue(SEED_REVIEWS);
    mockDb.getProductReviews.mockImplementation(async (pid: string) =>
      SEED_REVIEWS.filter((r) => r.productId === pid && r.isApproved)
    );
    mockDb.submitReview.mockImplementation(async (rev: Record<string, unknown>) => rev);
    mockDb.getWholesaleInquiries.mockResolvedValue([]);
    mockDb.getWholesaleInquiryByNumber.mockResolvedValue({
      id: "ws-1",
      inquiryNumber: "RKS-WS-2026-01",
      businessName: "Tanda Handloom",
      contactName: "Suresh",
      phone: "9839012345",
      city: "Tanda",
      state: "Uttar Pradesh",
      pincode: "224190",
      department: "men" as const,
      transportPreference: "VRL",
      items: [],
      totalMeters: 16,
      estimatedTotal: 3200,
      status: "new" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    mockDb.createWholesaleInquiry.mockImplementation(async (inq: Record<string, unknown>) => inq);
    mockDb.getNewsletterSubscribers.mockResolvedValue(["a@example.com"]);
    mockDb.getReturnRequests.mockResolvedValue([]);
    mockDb.getReturnRequestsForOrder.mockResolvedValue([]);
    mockDb.createReturnRequest.mockImplementation(async (req: Record<string, unknown>) => req);
    mockDb.updateReturnRequest.mockImplementation(async (id: string, patch: Record<string, unknown>) => ({
      id,
      requestNumber: "RKS-RET-2026-1001",
      orderId: "ord-1",
      orderNumber: "RKS-2026-1001",
      customerName: "Ramesh",
      customerPhone: "9839012345",
      action: "exchange",
      reason: "Sizing",
      details: "Need L size",
      status: patch.status || "approved",
      adminNotes: patch.adminNotes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
    mockDb.getProductQuestions.mockResolvedValue([]);
    mockDb.getAllProductQuestions.mockResolvedValue([]);
    mockDb.submitProductQuestion.mockImplementation(async (q: Record<string, unknown>) => q);
    mockDb.answerProductQuestion.mockImplementation(async (id: string, patch: Record<string, unknown>) => ({
      id,
      productId: SEED_PRODUCTS[0].id,
      askerName: "Ayesha",
      question: "Is cotton soft?",
      answer: patch.answer || "Yes, 60x60 cambric.",
      isApproved: Boolean(patch.isApproved),
      createdAt: new Date().toISOString(),
      answeredAt: new Date().toISOString(),
    }));
    mockDb.getStockNotifications.mockResolvedValue([]);
    mockDb.addStockNotification.mockImplementation(async (n: Record<string, unknown>) => n);
    mockDb.updateStockNotificationStatus.mockImplementation(async (id: string, status: string) => ({
      id,
      productId: SEED_PRODUCTS[0].id,
      productTitle: SEED_PRODUCTS[0].title,
      contact: "9839012345",
      status,
      createdAt: new Date().toISOString(),
    }));
  });

  it("handles PIN code serviceability & Tanda COD gating", async () => {
    const bad = await checkPincode(new Request("http://localhost/api/pincode?pincode=0123"));
    expect(bad.status).toBe(400);

    const tanda = await checkPincode(new Request("http://localhost/api/pincode?pincode=224190"));
    expect(tanda.status).toBe(200);
    expect((await tanda.json()).codAvailable).toBe(true);

    const lucknow = await checkPincode(new Request("http://localhost/api/pincode?pincode=226001"));
    expect((await lucknow.json()).codAvailable).toBe(false);
  });

  it("validates public coupons and enforces coupon minimum orders", async () => {
    const listRes = await getCoupons();
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    expect(Array.isArray(listJson.coupons)).toBe(true);

    const emptyRes = await validateCoupon(
      jsonReq("http://localhost/api/coupons/validate", "POST", { code: "", subtotal: 2000 })
    );
    expect(emptyRes.status).toBe(400);

    const lowRes = await validateCoupon(
      jsonReq("http://localhost/api/coupons/validate", "POST", { code: "RKS10", subtotal: 500 })
    );
    expect(lowRes.status).toBe(400);

    const okRes = await validateCoupon(
      jsonReq("http://localhost/api/coupons/validate", "POST", { code: "RKS10", subtotal: 2000 })
    );
    expect(okRes.status).toBe(200);
    expect((await okRes.json()).discount).toBe(200);
  });

  it("protects Admin APIs (products POST, sync, overview, orders PATCH)", async () => {
    const publicGet = await getProducts(new Request("http://localhost/api/products?q=cotton"));
    expect(publicGet.status).toBe(200);

    setSessionRole("customer");
    expect(
      (await createProduct(jsonReq("http://localhost/api/products", "POST", {}))).status
    ).toBe(403);
    expect((await syncProducts()).status).toBe(403);
    expect((await getAdminOverview()).status).toBe(403);
    expect(
      (await patchAdminOrder(jsonReq("http://localhost/api/admin/orders", "PATCH", {}))).status
    ).toBe(403);

    setSessionRole("admin");
    const overviewRes = await getAdminOverview();
    expect(overviewRes.status).toBe(200);
    const overview = await overviewRes.json();
    expect(overview.integrations).toBeDefined();
    expect(["cloudinary", "supabase-storage", "local"]).toContain(
      overview.integrations.storageProvider
    );

    const syncRes = await syncProducts();
    expect(syncRes.status).toBe(200);
    expect((await syncRes.json()).totalProducts).toBe(14);

    const shipRes = await patchAdminOrder(
      jsonReq("http://localhost/api/admin/orders", "PATCH", {
        orderId: SEED_ORDERS[0].id,
        orderStatus: "shipped",
        trackingNumber: "DLV987654321",
        trackingUrl: "",
      })
    );
    expect(shipRes.status).toBe(200);
    expect(mockDb.updateOrderStatus).toHaveBeenCalledWith(
      SEED_ORDERS[0].id,
      expect.objectContaining({
        trackingNumber: "DLV987654321",
        trackingUrl: "https://www.delhivery.com/track/package/DLV987654321",
      })
    );
  });

  it("enforces authentication & validation on Account profile & default address PATCH", async () => {
    expect(
      (await patchProfile(jsonReq("http://localhost/api/account/profile", "PATCH", {}))).status
    ).toBe(401);
    expect(
      (
        await patchDefaultAddress(
          jsonReq("http://localhost/api/account/addresses", "PATCH", { id: "addr-1" })
        )
      ).status
    ).toBe(401);

    setSessionRole("customer");
    const badGstin = await patchProfile(
      jsonReq("http://localhost/api/account/profile", "PATCH", {
        fullName: "Ramesh",
        phone: "9839012345",
        gstin: "BADGSTIN",
      })
    );
    expect(badGstin.status).toBe(400);

    const okProfile = await patchProfile(
      jsonReq("http://localhost/api/account/profile", "PATCH", {
        fullName: "Ramesh Gupta",
        phone: "9839012345",
        businessName: "Gupta Cloth",
        gstin: "09AAACH7409R1Z2",
      })
    );
    expect(okProfile.status).toBe(200);
    expect((await okProfile.json()).user.gstin).toBe("09AAACH7409R1Z2");

    const okAddr = await patchDefaultAddress(
      jsonReq("http://localhost/api/account/addresses", "PATCH", { id: "addr-1" })
    );
    expect(okAddr.status).toBe(200);
  });

  it("handles checkout COD PIN gating, 409 stock lock conflicts, verification, cancellation, and webhooks", async () => {
    const validCheckoutBody = {
      shippingAddress: {
        fullName: "Anil Kumar",
        phone: "9839012345",
        line1: "Hazratganj",
        city: "Lucknow",
        state: "Uttar Pradesh",
        pincode: "226001",
      },
      items: [
        {
          productId: SEED_PRODUCTS[0].id,
          size: SEED_PRODUCTS[0].sizes[0],
          color: SEED_PRODUCTS[0].variants[0].colorName,
          quantity: 1,
        },
      ],
      paymentMethod: "cod",
      idempotencyKey: "idem-test-key-1234",
    };

    const codOutside = await createOrder(
      jsonReq("http://localhost/api/orders", "POST", validCheckoutBody)
    );
    expect(codOutside.status).toBe(400);

    mockDb.createOrder.mockRejectedValueOnce(new InsufficientStockError("Insufficient stock left."));
    const stockConflict = await createOrder(
      jsonReq("http://localhost/api/orders", "POST", {
        ...validCheckoutBody,
        idempotencyKey: "idem-test-key-5678",
        shippingAddress: { ...validCheckoutBody.shippingAddress, pincode: "224190", city: "Tanda" },
      })
    );
    expect(stockConflict.status).toBe(409);

    mockDb.getOrderByNumber.mockResolvedValueOnce({
      ...SEED_ORDERS[0],
      paymentMethod: "razorpay",
      paymentStatus: "pending",
      orderStatus: "pending",
      razorpayOrderId: "order_rzp_111",
    });
    const replayMismatch = await verifyOrder(
      jsonReq("http://localhost/api/orders/verify", "POST", {
        orderId: SEED_ORDERS[0].orderNumber,
        razorpayOrderId: "order_rzp_999",
        razorpayPaymentId: "pay_123",
        razorpaySignature: "bad",
      })
    );
    expect(replayMismatch.status).toBe(400);

    const badWebhook = await razorpayWebhook(
      new Request("http://localhost/api/webhooks/razorpay", {
        method: "POST",
        headers: { "x-razorpay-signature": "invalid" },
        body: JSON.stringify({ event: "payment.captured" }),
      })
    );
    expect(badWebhook.status).toBe(401);

    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET || "rks_test_webhook_secret_123";
    process.env.RAZORPAY_WEBHOOK_SECRET = secret;
    const payload = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { id: "pay_ok", order_id: "order_rzp_111" } } },
    });
    const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
    const okWebhook = await razorpayWebhook(
      new Request("http://localhost/api/webhooks/razorpay", {
        method: "POST",
        headers: { "x-razorpay-signature": sig },
        body: payload,
      })
    );
    expect(okWebhook.status).toBe(200);

    mockDb.getOrderByNumber.mockResolvedValueOnce({
      ...SEED_ORDERS[0],
      customerPhone: "9839012345",
      orderStatus: "shipped",
      paymentStatus: "cod_pending",
    });
    const badCancel = await cancelOrder(
      jsonReq("http://localhost/api/orders/cancel", "POST", {
        orderNumber: SEED_ORDERS[0].orderNumber,
        phone: "9839012345",
      })
    );
    expect(badCancel.status).toBe(400);
  });

  it("supports verified review photos, moderation gating, wholesale quotes, and order tracking courier metadata", async () => {
    const revGet = await getReviews(
      new Request(`http://localhost/api/reviews?productId=${SEED_PRODUCTS[0].id}`)
    );
    expect(revGet.status).toBe(200);

    mockDb.getOrderByNumber.mockResolvedValueOnce({
      ...SEED_ORDERS[0],
      orderNumber: "RKS-2026-8888",
      customerPhone: "9839012345",
      orderStatus: "delivered",
      paymentStatus: "paid",
      items: [
        {
          ...SEED_ORDERS[0].items[0],
          productId: SEED_PRODUCTS[1].id,
        },
      ],
    });
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1]);
    const formData = new FormData();
    formData.append("file", new File([pngBytes], "fabric.png", { type: "image/png" }));
    formData.append("orderNumber", "RKS-2026-8888");
    formData.append("phone", "9839012345");
    formData.append("productId", SEED_PRODUCTS[1].id);
    const upRes = await uploadReviewPhoto(
      new Request("http://localhost/api/reviews/upload", {
        method: "POST",
        headers: { "x-forwarded-for": "10.20.1.5" },
        body: formData,
      })
    );
    expect(upRes.status).toBe(200);
    expect((await upRes.json()).url).toBe("/uploads/reviews/mock-img.png");

    mockDb.getOrderByNumber.mockResolvedValueOnce({
      ...SEED_ORDERS[0],
      orderNumber: "RKS-2026-8888",
      customerPhone: "9839012345",
      orderStatus: "delivered",
      paymentStatus: "paid",
      items: [
        {
          ...SEED_ORDERS[0].items[0],
          productId: SEED_PRODUCTS[1].id,
        },
      ],
    });
    const revRes = await postReview(
      jsonReq("http://localhost/api/reviews", "POST", {
        productId: SEED_PRODUCTS[1].id,
        orderNumber: "RKS-2026-8888",
        phone: "9839012345",
        rating: 5,
        title: "Soft pure weave",
        comment: "Very smooth and breathable cotton fabric.",
        photos: ["/uploads/reviews/mock-img.png"],
      })
    );
    expect(revRes.status).toBe(201);
    const revJson = await revRes.json();
    expect(revJson.requiresModeration).toBe(true);
    expect(revJson.review.isApproved).toBe(false);

    mockDb.getOrderByNumber.mockResolvedValueOnce({
      ...SEED_ORDERS[0],
      customerPhone: "9839012345",
      trackingNumber: "BD77665544",
      trackingUrl: "",
    });
    const trackRes = await trackOrder(
      new Request(
        `http://localhost/api/orders/track?orderNumber=${SEED_ORDERS[0].orderNumber}&phone=9839012345`,
        { headers: { "x-forwarded-for": "10.30.1.9" } }
      )
    );
    expect(trackRes.status).toBe(200);
    const trackJson = await trackRes.json();
    expect(trackJson.trackingInfo.courierName).toContain("Blue Dart");
    expect(trackJson.trackingInfo.trackingUrl).toContain("bluedart.com");

    const badWsTrack = await getWholesale(
      new Request("http://localhost/api/wholesale?inquiryNumber=RKS-WS-2026-01&phone=9999999999", {
        headers: { "x-forwarded-for": "10.30.1.10" },
      })
    );
    expect(badWsTrack.status).toBe(403);

    const badWsMoq = await createWholesale(
      jsonReq("http://localhost/api/wholesale", "POST", {
        businessName: "Test Cloth",
        contactName: "Amit",
        phone: "9839012345",
        city: "Tanda",
        state: "Uttar Pradesh",
        pincode: "224190",
        department: "men",
        transportPreference: "VRL",
        items: [{ productId: SEED_PRODUCTS[0].id, colorMix: "Maroon", meters: 4 }],
      })
    );
    expect(badWsMoq.status).toBe(400);
  });

  it("generates valid XML feed, health readiness, robots.txt, manifest, and full sitemap", async () => {
    const feedRes = await getFeedXml();
    expect(feedRes.status).toBe(200);
    expect(feedRes.headers.get("Content-Type")).toContain("application/xml");
    const xml = await feedRes.text();
    expect(xml).toContain('<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">');
    expect(xml).toContain(SEED_PRODUCTS[0].sku);

    const healthRes = await getHealth();
    expect(healthRes.status).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.ok).toBe(true);
    expect(healthJson.activeProducts).toBe(14);
    expect(healthJson.categories).toBe(7);

    const rob = robots();
    expect(JSON.stringify(rob)).toContain("/api/feed.xml");
    expect(JSON.stringify(rob)).toContain("/admin");

    const man = manifest();
    expect(man.theme_color).toBe("#6B1D2F");
    expect(man.background_color).toBe("#FAF7F2");

    const sm = await sitemap();
    expect(sm.length).toBeGreaterThanOrEqual(13 + 7 + 14);
  });

  it("handles Return/Exchange Portal, Product Q&A, Stock Alerts, and Admin GSTR-1 CSV export", async () => {
    // Return rejected if order is not yet delivered
    mockDb.getOrderByNumber.mockResolvedValueOnce({
      ...SEED_ORDERS[0],
      customerPhone: "9839012345",
      orderStatus: "shipped",
    });
    const notDelivered = await createReturn(
      jsonReq("http://localhost/api/orders/return", "POST", {
        orderNumber: SEED_ORDERS[0].orderNumber,
        phone: "9839012345",
        action: "exchange",
        reason: "Sizing / Cut Issue",
        details: "Please exchange Medium with Large.",
      })
    );
    expect(notDelivered.status).toBe(400);

    // Return accepted for delivered order
    mockDb.getOrderByNumber.mockResolvedValueOnce({
      ...SEED_ORDERS[0],
      customerPhone: "9839012345",
      orderStatus: "delivered",
    });
    const createdRet = await createReturn(
      jsonReq("http://localhost/api/orders/return", "POST", {
        orderNumber: SEED_ORDERS[0].orderNumber,
        phone: "9839012345",
        action: "exchange",
        reason: "Sizing / Cut Issue",
        details: "Need XL kurta cut instead of L cut.",
      })
    );
    expect(createdRet.status).toBe(201);
    const retJson = await createdRet.json();
    expect(retJson.request.requestNumber).toMatch(/^RKS-RET-/);

    // GET returns rejects mismatched phone (403)
    mockDb.getOrderByNumber.mockResolvedValueOnce({
      ...SEED_ORDERS[0],
      customerPhone: "9839012345",
    });
    const badRetGet = await getReturns(
      new Request(
        `http://localhost/api/orders/return?orderNumber=${SEED_ORDERS[0].orderNumber}&phone=9999999999`,
        { headers: { "x-forwarded-for": "10.40.1.2" } }
      )
    );
    expect(badRetGet.status).toBe(403);

    // Public Product Q&A and Stock Alert
    expect(
      (await getProductQuestions(new Request(`http://localhost/api/products/questions?productId=${SEED_PRODUCTS[0].id}`))).status
    ).toBe(200);

    const qaRes = await postProductQuestion(
      jsonReq("http://localhost/api/products/questions", "POST", {
        productId: SEED_PRODUCTS[0].id,
        askerName: "Zaid",
        askerPhone: "9839012345",
        question: "Does it include 2.5m bottom cloth as well?",
      })
    );
    expect(qaRes.status).toBe(201);
    expect((await qaRes.json()).question.isApproved).toBe(false);

    const notifyBad = await notifyStock(
      jsonReq("http://localhost/api/products/notify", "POST", {
        productId: SEED_PRODUCTS[0].id,
        contact: "not-valid",
      })
    );
    expect(notifyBad.status).toBe(400);

    const notifyOk = await notifyStock(
      jsonReq("http://localhost/api/products/notify", "POST", {
        productId: SEED_PRODUCTS[0].id,
        color: "Royal Maroon",
        contact: "9839012345",
      })
    );
    expect(notifyOk.status).toBe(201);

    // Admin gates + GST CSV Export + Return/QA/Alert moderation
    setSessionRole("customer");
    expect((await exportGstCsv()).status).toBe(403);
    expect(
      (await patchAdminReturn(jsonReq("http://localhost/api/admin/returns", "PATCH", { id: "ret-1", status: "approved" }))).status
    ).toBe(403);
    expect(
      (await patchAdminQuestion(jsonReq("http://localhost/api/admin/questions", "PATCH", { id: "qa-1", answer: "Yes", isApproved: true }))).status
    ).toBe(403);
    expect(
      (await patchAdminStockAlert(jsonReq("http://localhost/api/admin/stock-alerts", "PATCH", { id: "stk-1", status: "notified" }))).status
    ).toBe(403);

    setSessionRole("admin");
    const csvRes = await exportGstCsv();
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("Content-Type")).toContain("text/csv");
    expect(await csvRes.text()).toContain("HSN / SAC");

    expect(
      (await patchAdminReturn(jsonReq("http://localhost/api/admin/returns", "PATCH", { id: "ret-1", status: "approved" }))).status
    ).toBe(200);
    expect(
      (await patchAdminQuestion(jsonReq("http://localhost/api/admin/questions", "PATCH", { id: "qa-1", answer: "Yes, 2.5m bottom included.", isApproved: true }))).status
    ).toBe(200);
    expect(
      (await patchAdminStockAlert(jsonReq("http://localhost/api/admin/stock-alerts", "PATCH", { id: "stk-1", status: "notified" }))).status
    ).toBe(200);
  });
});
