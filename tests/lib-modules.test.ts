import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { trackStoreEvent } from "@/lib/analytics";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import {
  sendOrderConfirmationEmail,
  sendOrderShippedEmail,
  sendPasswordResetOtpEmail,
  sendWholesaleInquiryEmail,
} from "@/lib/email";
import {
  buildGstCsv,
  calculateOrderGstBreakdown,
  summarizeMonthlyGst,
} from "@/lib/gst";
import {
  buildWhatsAppUrl,
  calculateCartTotals,
  getBaseWholesaleRatePerMeter,
  getWholesaleTier,
} from "@/lib/pricing";
import { buildPageMetadata, getSiteUrl } from "@/lib/seo";
import { SEED_CATEGORIES, SEED_PRODUCTS } from "@/data/seed";

describe("Whole-Website Library & Structural Unit Tests", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
    if ("window" in globalThis) {
      delete (globalThis as Record<string, unknown>).window;
    }
  });

  it("handles email helpers safely when RESEND_API_KEY is absent", async () => {
    delete process.env.RESEND_API_KEY;
    const sampleOrder = {
      id: "ord-1",
      orderNumber: "RKS-2026-9999",
      customerName: "Test Buyer",
      customerPhone: "9839012345",
      customerEmail: "buyer@example.com",
      shippingAddress: {
        fullName: "Test Buyer",
        phone: "9839012345",
        line1: "Tanda",
        city: "Tanda",
        state: "Uttar Pradesh",
        pincode: "224190",
      },
      items: [],
      subtotal: 999,
      shippingFee: 0,
      codFee: 0,
      discountAmount: 0,
      total: 999,
      paymentMethod: "cod" as const,
      paymentStatus: "cod_pending" as const,
      orderStatus: "pending" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    expect(await sendOrderConfirmationEmail(sampleOrder)).toEqual({
      sent: false,
      mode: "skipped",
    });
    expect(await sendPasswordResetOtpEmail("buyer@example.com", "123456")).toEqual({
      sent: false,
    });
    expect(await sendOrderShippedEmail(sampleOrder)).toEqual({ sent: false });
    expect(
      await sendWholesaleInquiryEmail({
        id: "ws-1",
        inquiryNumber: "RKS-WS-1",
        businessName: "Test Traders",
        contactName: "Anil",
        phone: "9839012345",
        city: "Tanda",
        state: "Uttar Pradesh",
        pincode: "224190",
        department: "men",
        transportPreference: "VRL",
        items: [],
        totalMeters: 12,
        estimatedTotal: 2000,
        status: "new",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
    ).toEqual({ sent: false });
  });

  it("dispatches GA4 & Meta Pixel events safely and handles SSR no-ops", () => {
    expect(() =>
      trackStoreEvent("view_item", { value: 899, label: "Suit" })
    ).not.toThrow();

    const gtagMock = vi.fn();
    const fbqMock = vi.fn();
    (globalThis as Record<string, unknown>).window = {
      gtag: gtagMock,
      fbq: fbqMock,
    };

    trackStoreEvent("purchase", {
      value: 1499,
      transactionId: "RKS-2026-1001",
      items: [{ item_id: "SKU-1", item_name: "Jaipur Suit", price: 1499, quantity: 1 }],
    });
    expect(gtagMock).toHaveBeenCalledWith(
      "event",
      "purchase",
      expect.objectContaining({ currency: "INR", value: 1499, transaction_id: "RKS-2026-1001" })
    );
    expect(fbqMock).toHaveBeenCalledWith(
      "track",
      "Purchase",
      expect.objectContaining({ currency: "INR", value: 1499, content_ids: ["SKU-1"] })
    );

    trackStoreEvent("wholesale_quote", { value: 8500 });
    expect(fbqMock).toHaveBeenCalledWith(
      "track",
      "Lead",
      expect.objectContaining({ value: 8500 })
    );
  });

  it("resolves getSiteUrl priority and builds canonical/noIndex SEO metadata", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    delete process.env.VERCEL_URL;
    expect(getSiteUrl()).toBe("https://rk-sons-tanda.vercel.app");

    process.env.VERCEL_URL = "preview-123.vercel.app/";
    expect(getSiteUrl()).toBe("https://preview-123.vercel.app");

    process.env.VERCEL_PROJECT_PRODUCTION_URL = "rk-sons-tanda.vercel.app";
    expect(getSiteUrl()).toBe("https://rk-sons-tanda.vercel.app");

    process.env.NEXT_PUBLIC_SITE_URL = "https://rkandsons.in/";
    expect(getSiteUrl()).toBe("https://rkandsons.in");

    const meta = buildPageMetadata({
      title: "Admin",
      description: "Protected console",
      path: "admin",
      noIndex: true,
    });
    expect(meta.alternates?.canonical).toBe("/admin");
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(meta.openGraph?.url).toBe("https://rkandsons.in/admin");
  });

  it("computes edge-case pricing, WhatsApp URLs, and category-specific wholesale rates", () => {
    expect(buildWhatsAppUrl("+91 888-754-5425", "Namaste R K")).toBe(
      "https://wa.me/918887545425?text=Namaste%20R%20K"
    );

    const emptyBag = calculateCartTotals([], DEFAULT_STORE_SETTINGS, {
      paymentMethod: "cod",
    });
    expect(emptyBag.total).toBe(0);
    expect(emptyBag.shippingFee).toBe(0);
    expect(emptyBag.codFee).toBe(0);

    const suitRate = getBaseWholesaleRatePerMeter({
      price: 1100,
      categorySlug: "unstitched-cotton-suit-material",
    });
    const pantRate = getBaseWholesaleRatePerMeter({
      price: 900,
      categorySlug: "mens-pants",
    });
    expect(suitRate).toBeGreaterThanOrEqual(85);
    expect(pantRate).toBeGreaterThan(suitRate);

    const tier20 = getWholesaleTier(25, 200, 8);
    expect(tier20.valid).toBe(true);
    expect(tier20.discountPercent).toBe(20);
    expect(tier20.unitRatePerMeter).toBe(160);
    expect(tier20.lineTotal).toBe(4000);
  });

  it("verifies security gates on every Admin and Account route, all 7 category pages, and zero empty files", () => {
    const walk = (dir: string): string[] => {
      const results: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) results.push(...walk(full));
        else results.push(full);
      }
      return results;
    };

    const srcFiles = walk(path.join(process.cwd(), "src"));
    for (const file of srcFiles) {
      expect(fs.statSync(file).size).toBeGreaterThan(0);
    }

    const adminRoutes = walk(path.join(process.cwd(), "src/app/api/admin")).filter((f) =>
      f.endsWith("route.ts")
    );
    expect(adminRoutes.length).toBeGreaterThanOrEqual(11);
    for (const routeFile of adminRoutes) {
      const code = fs.readFileSync(routeFile, "utf8");
      expect(code).toContain('session.role !== "admin"');
      expect(code).toContain("403");
    }

    const accountRoutes = walk(path.join(process.cwd(), "src/app/api/account")).filter((f) =>
      f.endsWith("route.ts")
    );
    expect(accountRoutes.length).toBeGreaterThanOrEqual(3);
    for (const routeFile of accountRoutes) {
      const code = fs.readFileSync(routeFile, "utf8");
      expect(code).toContain("getCurrentSession");
      if (routeFile.endsWith(`${path.sep}sync${path.sep}route.ts`)) {
        expect(code).toContain("authenticated: false");
      } else {
        expect(code).toContain("401");
      }
    }

    for (const cat of SEED_CATEGORIES) {
      const pagePath = path.join(process.cwd(), "src/app", cat.slug, "page.tsx");
      expect(fs.existsSync(pagePath)).toBe(true);
      const src = fs.readFileSync(pagePath, "utf8");
      expect(src).toContain("CategoryPageView");
      expect(src).toContain("metadata");
    }

    const nextConfig = fs.readFileSync(path.join(process.cwd(), "next.config.ts"), "utf8");
    expect(nextConfig).not.toContain("unsafe-eval");
    expect(nextConfig).toContain("frame-ancestors 'self'");
    expect(nextConfig).toContain("nosniff");

    expect(SEED_PRODUCTS.length).toBe(14);
    expect(SEED_CATEGORIES.length).toBe(7);

    const cartPage = fs.readFileSync(path.join(process.cwd(), "src/app/cart/page.tsx"), "utf8");
    expect(cartPage).toContain("Save Later");

    const ordersPage = fs.readFileSync(path.join(process.cwd(), "src/app/orders/page.tsx"), "utf8");
    expect(ordersPage).toContain("Request Return / Exchange");
    expect(ordersPage).toContain("/api/orders/return");

    const pdpClient = fs.readFileSync(
      path.join(process.cwd(), "src/components/ProductDetailClient.tsx"),
      "utf8"
    );
    expect(pdpClient).toContain("ProductQASection");
    expect(pdpClient).toContain("/api/products/notify");

    const adminPage = fs.readFileSync(path.join(process.cwd(), "src/app/admin/page.tsx"), "utf8");
    expect(adminPage).toContain("Export GSTR-1 GST CSV");
    expect(adminPage).toContain("Category Revenue Mix");
    expect(adminPage).toContain("Customer Fabric Questions");
    expect(adminPage).toContain("Back-in-Stock Alerts");
  });

  it("calculates 5% textile GST split (CGST+SGST vs IGST), monthly GSTR-1 summary, and safe CSV", () => {
    const upOrder = {
      id: "o-up",
      orderNumber: "RKS-2026-2001",
      customerName: "Ramesh =CMD()",
      customerPhone: "9839012345",
      shippingAddress: {
        fullName: "Ramesh",
        phone: "9839012345",
        line1: "Tanda",
        city: "Tanda",
        state: "Uttar Pradesh",
        pincode: "224190",
      },
      items: [],
      subtotal: 1050,
      shippingFee: 0,
      codFee: 0,
      discountAmount: 0,
      total: 1050,
      paymentMethod: "cod" as const,
      paymentStatus: "cod_pending" as const,
      orderStatus: "delivered" as const,
      createdAt: "2026-12-05T10:00:00.000Z",
      updatedAt: "2026-12-05T10:00:00.000Z",
    };

    const dlOrder = {
      ...upOrder,
      id: "o-dl",
      orderNumber: "RKS-2026-2002",
      customerName: "Priya Verma",
      shippingAddress: { ...upOrder.shippingAddress, city: "New Delhi", state: "Delhi", pincode: "110001" },
    };

    const upBreak = calculateOrderGstBreakdown(upOrder);
    expect(upBreak.taxableValue).toBe(1000);
    expect(upBreak.cgst).toBe(25);
    expect(upBreak.sgst).toBe(25);
    expect(upBreak.igst).toBe(0);
    expect(upBreak.supplyType).toBe("Intra-State (UP)");

    const dlBreak = calculateOrderGstBreakdown(dlOrder);
    expect(dlBreak.taxableValue).toBe(1000);
    expect(dlBreak.cgst).toBe(0);
    expect(dlBreak.sgst).toBe(0);
    expect(dlBreak.igst).toBe(50);
    expect(dlBreak.supplyType).toBe("Inter-State");

    const cancelledOrder = { ...upOrder, id: "o-can", orderStatus: "cancelled" as const };
    const summary = summarizeMonthlyGst([upOrder, dlOrder, cancelledOrder]);
    expect(summary.totals.orderCount).toBe(2);
    expect(summary.totals.invoiceValue).toBe(2100);
    expect(summary.totals.totalGst).toBe(100);
    expect(summary.totals.cgst).toBe(25);
    expect(summary.totals.sgst).toBe(25);
    expect(summary.totals.igst).toBe(50);
    expect(summary.months[0].month).toBe("2026-12");

    const csv = buildGstCsv([upOrder, cancelledOrder]);
    expect(csv).toContain("Order Number");
    expect(csv).toContain("RKS-2026-2001");
    expect(csv).toContain("Intra-State (UP)");
    expect(csv).not.toContain("o-can");
  });
});
