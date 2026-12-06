import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SEED_PRODUCTS, SEED_REVIEWS } from "@/data/seed";
import {
  buildAdminProductPayload,
  formatDbWriteError,
  normalizeCodPincodes,
} from "@/lib/admin-helpers";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import { tUi } from "@/lib/i18n";
import { buildPageMetadata, DEFAULT_OG_IMAGE, getSiteUrl } from "@/lib/seo";
import {
  applyOrderStockReservation,
  canFulfillStockLine,
  InsufficientStockError,
} from "@/lib/stock";
import {
  buildCustomerWhatsAppDispatchUrl,
  buildWhatsAppDispatchMessage,
  inferCourierName,
  inferCourierTrackingUrl,
} from "@/lib/tracking";
import {
  getDefaultToastDuration,
  removeToastById,
  type ToastMessage,
  upsertToastList,
} from "@/lib/toast";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  buildUploadFilename,
  getUploadBucketName,
  isReadOnlyServerlessEnv,
  MAX_IMAGE_UPLOAD_BYTES,
  mimeTypeForImageExt,
} from "@/lib/upload";
import {
  calculateCartTotals,
  calculateCouponDiscount,
  formatINR,
  getBaseWholesaleRatePerMeter,
  getDiscountPercent,
  getWholesaleTier,
  isCodAvailableForPincode,
  resolveIndianPincodeMeta,
  WHOLESALE_MIN_METERS,
} from "@/lib/pricing";
import {
  checkRateLimit,
  detectImageExtension,
  escapeHtml,
  safeHttpUrl,
  sanitizeCsvCell,
  sanitizeSlug,
  sanitizeText,
  signOrderReceiptToken,
  signPasswordResetToken,
  signSessionToken,
  verifyOrderReceiptToken,
  verifyPasswordResetToken,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
  verifySessionToken,
} from "@/lib/security";
import {
  createOrderSchema,
  contactQuerySchema,
  customerCancelOrderSchema,
  productInputSchema,
  profileUpdateSchema,
  reviewInputSchema,
  savedAddressSchema,
  wholesaleInquirySchema,
} from "@/lib/validation";

describe("R K & Sons Pricing, Shipping & Tanda COD Rules", () => {
  it("charges ₹70 shipping below ₹999 and ₹0 at or above ₹999", () => {
    const low = calculateCartTotals(
      [{ price: 899, mrp: 1299, quantity: 1 }],
      DEFAULT_STORE_SETTINGS
    );
    expect(low.subtotal).toBe(899);
    expect(low.shippingFee).toBe(70);
    expect(low.total).toBe(969);
    expect(low.freeShippingRemaining).toBe(100);

    const free = calculateCartTotals(
      [{ price: 999, mrp: 1450, quantity: 1 }],
      DEFAULT_STORE_SETTINGS
    );
    expect(free.shippingFee).toBe(0);
    expect(free.total).toBe(999);
    expect(free.qualifiesFreeShipping).toBe(true);
  });

  it("allows COD only for Tanda area PIN codes", () => {
    expect(isCodAvailableForPincode("224190", DEFAULT_STORE_SETTINGS)).toBe(true);
    expect(isCodAvailableForPincode("224122", DEFAULT_STORE_SETTINGS)).toBe(true);
    expect(isCodAvailableForPincode("226001", DEFAULT_STORE_SETTINGS)).toBe(false);
    expect(isCodAvailableForPincode("110001", DEFAULT_STORE_SETTINGS)).toBe(false);
    expect(isCodAvailableForPincode("123", DEFAULT_STORE_SETTINGS)).toBe(false);
  });

  it("calculates percentage & flat coupons with min order and max cap", () => {
    const cpn = {
      id: "1",
      code: "RKS10",
      description: "10% off",
      discountType: "percentage" as const,
      discountValue: 10,
      minOrderAmount: 1499,
      maxDiscount: 350,
      isActive: true,
    };

    expect(calculateCouponDiscount(1000, cpn).valid).toBe(false);
    expect(calculateCouponDiscount(2000, cpn)).toEqual({
      valid: true,
      discount: 200,
    });
    expect(calculateCouponDiscount(5000, cpn)).toEqual({
      valid: true,
      discount: 350,
    });
  });

  it("formats INR and discount percentage accurately", () => {
    expect(formatINR(1299)).toContain("1,299");
    expect(getDiscountPercent(899, 1299)).toBe(31);
    expect(getDiscountPercent(1000, 1000)).toBe(0);
  });
});

describe("Security, Validation & Sanitization", () => {
  it("strips HTML/XSS tags and formats clean slugs", () => {
    expect(sanitizeText("<script>alert(1)</script>Hello <b>World</b>")).toBe(
      "alert(1)Hello World"
    );
    expect(sanitizeSlug("Jaipur Floral Pure Cotton Suit!")).toBe(
      "jaipur-floral-pure-cotton-suit"
    );
  });

  it("signs and verifies HMAC session tokens", () => {
    const token = signSessionToken({
      userId: "u1",
      email: "admin@rkandsons.in",
      fullName: "Admin",
      role: "admin",
    });
    const decoded = verifySessionToken(token);
    expect(decoded?.userId).toBe("u1");
    expect(decoded?.role).toBe("admin");
    expect(verifySessionToken(`${token}tamper`)).toBeNull();
  });

  it("enforces rate limiting after threshold", () => {
    const key = `test-ip-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60000).allowed).toBe(false);
  });

  it("validates Indian phone and PIN codes in checkout schema", () => {
    const valid = createOrderSchema.safeParse({
      shippingAddress: {
        fullName: "Aarav Verma",
        phone: "9839012345",
        line1: "Chintaura Road, Tanda",
        city: "Tanda",
        state: "Uttar Pradesh",
        pincode: "224190",
      },
      items: [
        {
          productId: "prod-1",
          size: "Unstitched 3-Pc Set (2.5m + 2.5m + 2.25m)",
          color: "Royal Maroon",
          quantity: 1,
        },
      ],
      paymentMethod: "cod",
      idempotencyKey: "idemp_12345678",
    });
    expect(valid.success).toBe(true);

    const invalidPin = createOrderSchema.safeParse({
      shippingAddress: {
        fullName: "Aarav Verma",
        phone: "12345",
        line1: "Chintaura Road",
        city: "Tanda",
        state: "Uttar Pradesh",
        pincode: "00012",
      },
      items: [
        {
          productId: "prod-1",
          size: "Unstitched 3-Pc Set (2.5m + 2.5m + 2.25m)",
          color: "Royal Maroon",
          quantity: 1,
        },
      ],
      paymentMethod: "cod",
      idempotencyKey: "idemp_12345678",
    });
    expect(invalidPin.success).toBe(false);
  });

  it("rejects short contact queries and accepts valid ones", () => {
    expect(
      contactQuerySchema.safeParse({
        name: "Rohan",
        phone: "9839012345",
        department: "men",
        subject: "Shirt inquiry",
        message: "Do you have XL size in stock?",
      }).success
    ).toBe(true);

    expect(
      contactQuerySchema.safeParse({
        name: "R",
        phone: "123",
        department: "men",
        subject: "Hi",
        message: "No",
      }).success
    ).toBe(false);
  });

  it("verifies test-mode Razorpay fallback signature safely", () => {
    expect(verifyRazorpaySignature("order_1", "pay_1", "test_mode_verified")).toBe(
      true
    );
    expect(verifyRazorpaySignature("order_1", "pay_1", "bad_sig")).toBe(false);
  });

  it("signs and verifies order receipt tokens and password reset OTP tokens", () => {
    const receiptToken = signOrderReceiptToken("RKS-2026-1001");
    expect(verifyOrderReceiptToken("RKS-2026-1001", receiptToken)).toBe(true);
    expect(verifyOrderReceiptToken("RKS-2026-9999", receiptToken)).toBe(false);
    expect(verifyOrderReceiptToken("RKS-2026-1001", `${receiptToken}x`)).toBe(
      false
    );

    const resetToken = signPasswordResetToken("user@rkandsons.in", "482910");
    expect(
      verifyPasswordResetToken("user@rkandsons.in", "482910", resetToken)
    ).toBe(true);
    expect(
      verifyPasswordResetToken("user@rkandsons.in", "000000", resetToken)
    ).toBe(false);
    expect(
      verifyPasswordResetToken("other@rkandsons.in", "482910", resetToken)
    ).toBe(false);
  });

  it("rejects Razorpay webhook calls when signature is missing or invalid", () => {
    expect(verifyRazorpayWebhookSignature('{"event":"payment.captured"}', "")).toBe(
      false
    );
  });

  it("validates verified buyer review input and checkout custom tailoring notes", () => {
    const validReview = reviewInputSchema.safeParse({
      productId: "prod-1",
      orderNumber: "RKS-2026-1001",
      phone: "9839012345",
      reviewerName: "Anjali Verma",
      rating: 5,
      title: "Pure soft cambric cotton",
      comment: "Cloth quality and print remained bright after first wash.",
    });
    expect(validReview.success).toBe(true);

    const invalidRating = reviewInputSchema.safeParse({
      productId: "prod-1",
      orderNumber: "RKS-2026-1001",
      phone: "9839012345",
      reviewerName: "Anjali",
      rating: 6,
      title: "Great",
      comment: "Nice fabric",
    });
    expect(invalidRating.success).toBe(false);

    const validOrderWithNote = createOrderSchema.safeParse({
      paymentMethod: "cod",
      idempotencyKey: "idemp_custom_note_1",
      shippingAddress: {
        fullName: "Ramesh Yadav",
        phone: "9839012345",
        line1: "Chintaura Road, Tanda",
        city: "Tanda",
        state: "Uttar Pradesh",
        pincode: "224190",
      },
      items: [
        {
          productId: "prod-1",
          size: "2.5m Top + 2.5m Bottom + 2.25m Dupatta",
          color: "Maroon",
          quantity: 1,
          customNote: "Keep 2.5m shirt cut together",
        },
      ],
    });
    expect(validOrderWithNote.success).toBe(true);
  });

  it("enforces minimum 8 Mtr MOQ, tiered wholesale rates (8-50 Mtr), PIN lookup, and GSTIN format", () => {
    const baseRate = getBaseWholesaleRatePerMeter({
      price: 899,
      categorySlug: "unstitched-cotton-suit-material",
    });
    expect(baseRate).toBeGreaterThanOrEqual(85);

    const belowMoq = getWholesaleTier(7, 200, WHOLESALE_MIN_METERS);
    expect(belowMoq.valid).toBe(false);

    const starter = getWholesaleTier(8, 200);
    expect(starter.valid).toBe(true);
    expect(starter.discountPercent).toBe(15);
    expect(starter.unitRatePerMeter).toBe(170);
    expect(starter.lineTotal).toBe(1360);

    const midTier = getWholesaleTier(20, 200);
    expect(midTier.discountPercent).toBe(20);

    const millTier = getWholesaleTier(50, 200);
    expect(millTier.discountPercent).toBe(25);
    expect(millTier.unitRatePerMeter).toBe(150);

    expect(resolveIndianPincodeMeta("224190")).toEqual({
      city: "Tanda",
      state: "Uttar Pradesh",
    });
    expect(resolveIndianPincodeMeta("110001")).toEqual({
      city: "New Delhi",
      state: "Delhi",
    });

    const badWholesale = wholesaleInquirySchema.safeParse({
      businessName: "Sharma Vastra",
      contactName: "Mohan",
      phone: "9839011223",
      city: "Tanda",
      state: "Uttar Pradesh",
      pincode: "224190",
      department: "women",
      transportPreference: "Local Tanda Pickup",
      items: [{ productId: "prod-1", colorMix: "Maroon", meters: 6 }],
    });
    expect(badWholesale.success).toBe(false);

    const goodWholesale = wholesaleInquirySchema.safeParse({
      businessName: "Sharma Vastra",
      contactName: "Mohan",
      phone: "9839011223",
      gstin: "09ABCDE1234F1Z5",
      city: "Tanda",
      state: "Uttar Pradesh",
      pincode: "224190",
      department: "women",
      transportPreference: "Transport / Bilty (VRL / TCI)",
      items: [{ productId: "prod-1", colorMix: "Assorted Shades", meters: 24 }],
    });
    expect(goodWholesale.success).toBe(true);
  });

  it("validates bilingual copy helpers, customer self-cancel schema, and saved addresses", () => {
    expect(tUi("en").secureCheckout).toBe("Secure Checkout");
    expect(tUi("hi").bagTitle).toContain("Cart");

    expect(
      customerCancelOrderSchema.safeParse({
        orderNumber: "RKS-2026-1001",
        phone: "9839012345",
      }).success
    ).toBe(true);
    expect(
      customerCancelOrderSchema.safeParse({
        orderNumber: "RKS-2026-1001",
        phone: "123",
      }).success
    ).toBe(false);

    expect(
      savedAddressSchema.safeParse({
        label: "Shop",
        fullName: "Ramesh Gupta",
        phone: "9839012345",
        line1: "Chintaura Road, Tanda",
        city: "Tanda",
        state: "Uttar Pradesh",
        pincode: "224190",
        isDefault: true,
      }).success
    ).toBe(true);
  });

  it("escapes HTML, validates tracking URLs, neutralizes CSV formulas, and checks image magic bytes", () => {
    expect(escapeHtml('<script>"R&K"</script>')).toBe(
      "&lt;script&gt;&quot;R&amp;K&quot;&lt;/script&gt;"
    );

    expect(safeHttpUrl("https://track.delhivery.com/p/123")).toBe(
      "https://track.delhivery.com/p/123"
    );
    expect(safeHttpUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeHttpUrl("data:text/html,hi")).toBeUndefined();

    expect(sanitizeCsvCell("=cmd|'/C calc'!A0")).toBe('"\'=cmd|\'/C calc\'!A0"');
    expect(sanitizeCsvCell('+91 "8887545425"')).toBe('"\'+91 ""8887545425"""');
    expect(sanitizeCsvCell("RKS-2026-1001")).toBe('"RKS-2026-1001"');

    // PNG header: 89 50 4E 47 0D 0A 1A 0A + padding to 12 bytes
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1,
    ]);
    expect(detectImageExtension(pngBytes)).toBe("png");

    // JPEG header
    const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(detectImageExtension(jpgBytes)).toBe("jpg");

    // Fake text disguised as image
    const fakeSvg = new TextEncoder().encode("<svg><script>alert(1)</script></svg>");
    expect(detectImageExtension(fakeSvg)).toBeNull();
  });

  it("enforces mobile responsiveness invariants across globals, layout, header, and components", () => {
    const readSrc = (rel: string) =>
      fs.readFileSync(path.join(process.cwd(), rel), "utf8");

    const globals = readSrc("src/app/globals.css");
    expect(globals).toContain("overflow-x: clip");
    expect(globals).toContain("max-width: 100%");
    expect(globals).toContain("@media (min-width: 1024px)");

    const layout = readSrc("src/app/layout.tsx");
    expect(layout).toContain("overflow-x-clip");
    expect(layout).toContain("min-w-0 flex-1");

    const header = readSrc("src/components/Header.tsx");
    expect(header).toContain("min-w-0 flex-1 truncate");
    expect(header).toContain("overflow-x-clip");

    const brandLogo = readSrc("src/components/BrandLogo.tsx");
    expect(brandLogo).toContain("hidden sm:block");
    expect(brandLogo).toContain("text-[15px] sm:text-2xl");

    const componentsToCheck = [
      "src/app/page.tsx",
      "src/app/cart/page.tsx",
      "src/components/CartDrawer.tsx",
      "src/components/ProductCard.tsx",
      "src/components/ProductDetailClient.tsx",
    ];
    for (const file of componentsToCheck) {
      const content = readSrc(file);
      expect(content).not.toMatch(/\b(h-18|w-22|backdrop-blur-xs|shadow-xs|xs:grid-cols-)\b/);
    }
  });

  it("supports pending -> success/error in-place toast lifecycle and preserves active pending toasts", () => {
    expect(getDefaultToastDuration("pending")).toBe(45000);
    expect(getDefaultToastDuration("error")).toBeGreaterThan(
      getDefaultToastDuration("success")
    );

    const t1: ToastMessage = { id: "upload-1", text: "Uploading photo...", tone: "pending" };
    let list = upsertToastList([], t1, 3);
    expect(list).toHaveLength(1);
    expect(list[0].tone).toBe("pending");

    // Push 3 info/success toasts while pending toast is active — pending stays visible
    list = upsertToastList(list, { id: "i1", text: "Info 1", tone: "info" }, 3);
    list = upsertToastList(list, { id: "i2", text: "Info 2", tone: "info" }, 3);
    list = upsertToastList(list, { id: "i3", text: "Info 3", tone: "info" }, 3);
    expect(list).toHaveLength(3);
    expect(list.some((t) => t.id === "upload-1" && t.tone === "pending")).toBe(true);

    // Resolve same toast ID in-place to success
    list = upsertToastList(list, { id: "upload-1", text: "Uploaded!", tone: "success" }, 3);
    expect(list.filter((t) => t.id === "upload-1")).toHaveLength(1);
    expect(list.find((t) => t.id === "upload-1")?.tone).toBe("success");

    list = removeToastById(list, "upload-1");
    expect(list.some((t) => t.id === "upload-1")).toBe(false);
  });

  it("validates upload constraints, serverless guards, and Supabase Storage helpers", () => {
    expect(MAX_IMAGE_UPLOAD_BYTES).toBe(4 * 1024 * 1024);
    expect(ALLOWED_UPLOAD_MIME_TYPES.has("image/jpeg")).toBe(true);
    expect(ALLOWED_UPLOAD_MIME_TYPES.has("image/jpg")).toBe(true);
    expect(ALLOWED_UPLOAD_MIME_TYPES.has("image/png")).toBe(true);
    expect(ALLOWED_UPLOAD_MIME_TYPES.has("image/webp")).toBe(true);
    expect(ALLOWED_UPLOAD_MIME_TYPES.has("image/svg+xml")).toBe(false);

    expect(mimeTypeForImageExt("jpg")).toBe("image/jpeg");
    expect(mimeTypeForImageExt("png")).toBe("image/png");
    expect(mimeTypeForImageExt("webp")).toBe("image/webp");

    const fname = buildUploadFilename("webp");
    expect(fname).toMatch(/^prod-\d+-[a-f0-9]{8}\.webp$/);

    expect(isReadOnlyServerlessEnv({ VERCEL: "1" })).toBe(true);
    expect(isReadOnlyServerlessEnv({ AWS_LAMBDA_FUNCTION_NAME: "fn" })).toBe(true);
    expect(isReadOnlyServerlessEnv({})).toBe(false);

    expect(getUploadBucketName({})).toBe("product-images");
    expect(getUploadBucketName({ SUPABASE_STORAGE_BUCKET: "custom-assets" })).toBe(
      "custom-assets"
    );
  });

  it("builds valid Admin product payloads (including fabricDetails/care/MOQ), normalizes PINs, and maps DB errors", () => {
    const payload = buildAdminProductPayload({
      title: "Lucknowi Mul Cotton Suit",
      sku: "RKS-WMC-209",
      categorySlug: "unstitched-cotton-suit-material",
      price: "1299",
      mrp: "999", // lower than price -> normalized up to price
      fabric: "100% Cambric Cotton",
      fabricDetails: "110 GSM breathable summer weave",
      careInstructions: "Gentle cold hand wash separately",
      shortDescription: "Pure breathable Lucknowi embroidered suit set",
      description: "Three-piece unstitched set direct from R K & Sons, Tanda.",
      imagesText: "https://example.supabase.co/storage/v1/object/public/product-images/a.jpg",
      sizesText: "2.5m Top + 2.5m Bottom + 2.25m Dupatta",
      sizeChartType: "unstitched-suit",
      primaryColor: "Ivory Cream",
      primaryColorHex: "#F5F0E6",
      extraVariants: [],
      stock: "18",
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: false,
      isActive: true,
      wholesaleMoqMeters: "3", // below 8 -> clamped to 8
      wholesaleRatePerMeter: "145",
    });

    expect(payload.mrp).toBe(1299);
    expect(payload.wholesaleMoqMeters).toBe(8);
    expect(payload.wholesaleRatePerMeter).toBe(145);
    expect(payload.fabricDetails).toBe("110 GSM breathable summer weave");
    expect(payload.careInstructions).toBe("Gentle cold hand wash separately");
    expect(productInputSchema.safeParse(payload).success).toBe(true);

    expect(normalizeCodPincodes("224190, 012345, 224122, 224190, abc, 22419")).toEqual([
      "224190",
      "224122",
    ]);

    expect(formatDbWriteError(new Error("permission denied for table products (42501)")).status).toBe(500);
    expect(formatDbWriteError(new Error("permission denied for table products (42501)")).message).toContain("42501");
    expect(formatDbWriteError(new Error("duplicate key value violates unique constraint (23505)")).status).toBe(400);
    expect(formatDbWriteError(new Error("insert violates foreign key constraint (23503)")).status).toBe(400);
    expect(formatDbWriteError(new Error("socket hang up"), "Failed to save").status).toBe(500);
  });

  it("ensures Admin UI, upload route, schema GRANTs, and Supabase DB mutations follow reliability contracts", () => {
    const readSrc = (rel: string) =>
      fs.readFileSync(path.join(process.cwd(), rel), "utf8");

    const uploadRoute = readSrc("src/app/api/admin/upload/route.ts");
    expect(uploadRoute).toContain("uploadVerifiedImageBuffer");

    const uploadLib = readSrc("src/lib/upload.ts");
    expect(uploadLib).toContain("sb.storage");
    expect(uploadLib).toContain("supabase-storage");
    expect(uploadLib).toContain("isReadOnlyServerlessEnv()");

    const dbSrc = readSrc("src/lib/db/index.ts");
    expect(dbSrc).toContain("if (error) {\n          throw new Error(error.message);\n        }");
    expect(dbSrc).toContain("maybeSingle()");

    const schemaSql = readSrc("supabase/schema.sql");
    expect(schemaSql).toContain("alter table public.product_reviews enable row level security");

    const adminPage = readSrc("src/app/admin/page.tsx");
    expect(adminPage).toContain("pFabricDetails");
    expect(adminPage).toContain("pCareInstructions");
    expect(adminPage).toContain("cMaxDiscount");
    expect(adminPage).toContain("bImageUrl");
    expect(adminPage).toContain("settingsForm.codFee");
    expect(adminPage).toContain("settingsForm.heroSubtitle");
    expect(adminPage).toContain("settingsForm.promoBannerCode");
    expect(adminPage).toContain('"pending"');
  });

  it("ensures all 14 products have 4-angle images on disk, verified reviews, compressed JPEGs, and trust assets", () => {
    for (const product of SEED_PRODUCTS) {
      expect(product.images.length).toBeGreaterThanOrEqual(4);
      for (const imgPath of product.images) {
        const diskPath = path.join(process.cwd(), "public", imgPath.replace(/^\//, ""));
        expect(fs.existsSync(diskPath)).toBe(true);
      }
      const productReviews = SEED_REVIEWS.filter(
        (r) => r.productId === product.id && r.isVerifiedPurchase && r.isApproved
      );
      expect(productReviews.length).toBeGreaterThanOrEqual(1);
    }

    // Check trust images & OpenGraph preview image exist and are web-compressed (< 260 KB)
    for (const relImg of [
      "public/images/showroom-tanda.jpg",
      "public/images/customer-trust.jpg",
      "public/images/og-preview.jpg",
      "public/images/hero-banner.jpg",
    ]) {
      const full = path.join(process.cwd(), relImg);
      expect(fs.existsSync(full)).toBe(true);
      const sizeKb = fs.statSync(full).size / 1024;
      expect(sizeKb).toBeLessThan(260);
    }
  });

  it("validates OpenGraph link previews, canonical metadata, SSR Wholesale/Shop, filters, and tracking contracts", () => {
    expect(getSiteUrl()).toMatch(/^https?:\/\//);
    const meta = buildPageMetadata({
      title: "Wholesale Fabrics",
      description: "Bulk orders 8-50 Mtr",
      path: "/wholesale",
    });
    expect(meta.alternates?.canonical).toBe("/wholesale");
    expect(meta.openGraph).toBeTruthy();
    expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
    expect(DEFAULT_OG_IMAGE).toBe("/images/og-preview.jpg");

    const readSrc = (rel: string) =>
      fs.readFileSync(path.join(process.cwd(), rel), "utf8");

    const wholesalePage = readSrc("src/app/wholesale/page.tsx");
    expect(wholesalePage).not.toContain("Loading Wholesale Catalog");
    expect(wholesalePage).not.toContain("<Suspense");

    const shopPage = readSrc("src/app/shop/page.tsx");
    expect(shopPage).not.toContain("<Suspense");

    const wholesaleClient = readSrc("src/components/WholesaleClient.tsx");
    expect(wholesaleClient).toContain("HSN 5208 / 5407");
    expect(wholesaleClient).toContain("Transport / Bilty Charges");
    expect(wholesaleClient).toContain("8 Mtr Minimum Per Fabric");

    const catalogBrowser = readSrc("src/components/CatalogBrowser.tsx");
    expect(catalogBrowser).toContain("COLOR_FAMILIES");
    expect(catalogBrowser).toContain("Availability");
    expect(catalogBrowser).toContain("Min ₹");
    expect(catalogBrowser).toContain("Max ₹");

    const pdpClient = readSrc("src/components/ProductDetailClient.tsx");
    expect(pdpClient).toContain("Back / Fold");
    expect(pdpClient).toContain("Fabric Texture");

    const pdpPage = readSrc("src/app/products/[slug]/page.tsx");
    expect(pdpPage).toContain("AggregateRating");
    expect(pdpPage).toContain("BreadcrumbList");
  });

  it("enforces race-safe stock reservations and detects insufficient stock", () => {
    const sample1 = {
      ...SEED_PRODUCTS[0],
      stock: 10,
      isActive: true,
      variants: [{ ...SEED_PRODUCTS[0].variants[0], colorName: "Royal Maroon", stock: 10 }],
    };
    const sample2 = {
      ...SEED_PRODUCTS[1],
      stock: 4,
      isActive: true,
      variants: [{ ...SEED_PRODUCTS[1].variants[0], colorName: "Classic White", stock: 4 }],
    };

    expect(canFulfillStockLine(sample1, "Royal Maroon", 3).ok).toBe(true);
    expect(canFulfillStockLine(sample2, "Classic White", 5).ok).toBe(false);

    const reserved = applyOrderStockReservation(
      [sample1, sample2],
      [
        { productId: sample1.id, color: "Royal Maroon", quantity: 3 },
        { productId: sample1.id, color: "Royal Maroon", quantity: 2 },
        { productId: sample2.id, color: "Classic White", quantity: 4 },
      ]
    );
    expect(reserved[0].stock).toBe(5);
    expect(reserved[0].variants[0].stock).toBe(5);
    expect(reserved[1].stock).toBe(0);

    expect(() =>
      applyOrderStockReservation(
        [{ ...sample1, stock: 3, variants: [{ ...sample1.variants[0], colorName: "Royal Maroon", stock: 3 }] }],
        [
          { productId: sample1.id, color: "Royal Maroon", quantity: 2 },
          { productId: sample1.id, color: "Royal Maroon", quantity: 2 },
        ]
      )
    ).toThrow(InsufficientStockError);
  });

  it("infers courier URLs, courier names, and generates WhatsApp dispatch messages", () => {
    expect(inferCourierTrackingUrl("DLV123456789")).toContain("delhivery.com");
    expect(inferCourierTrackingUrl("BD9876543")).toContain("bluedart.com");
    expect(inferCourierTrackingUrl("DTDC112233")).toContain("dtdc.in");
    expect(inferCourierTrackingUrl("TANDA9988")).toBe("");

    expect(inferCourierName("TANDA01", "cod")).toContain("Tanda Local");
    expect(inferCourierName("DLV123", "razorpay")).toContain("Delhivery");

    const sampleOrder = {
      orderNumber: "RKS-2026-1050",
      customerName: "Anil Verma",
      customerPhone: "9839012345",
      orderStatus: "shipped" as const,
      trackingNumber: "DLV778899",
      total: 1499,
      shippingAddress: {
        fullName: "Anil Verma",
        phone: "9839012345",
        line1: "Hazratganj Market",
        city: "Lucknow",
        state: "Uttar Pradesh",
        pincode: "226001",
      },
    };

    const msg = buildWhatsAppDispatchMessage(sampleOrder);
    expect(msg).toContain("RKS-2026-1050");
    expect(msg).toContain("DLV778899");
    expect(msg).toContain("delhivery.com");

    const waUrl = buildCustomerWhatsAppDispatchUrl(sampleOrder);
    expect(waUrl).toMatch(/^https:\/\/wa\.me\/919839012345\?text=/);
  });

  it("validates B2B profile GSTIN updates, photo review schemas, seed.sql completeness, and Phase 3 UI", () => {
    expect(
      profileUpdateSchema.safeParse({
        fullName: "Ramesh Kumar",
        phone: "9839012345",
        businessName: "Gupta Vastra Kendra",
        gstin: "09AAACH7409R1Z2",
      }).success
    ).toBe(true);

    expect(
      profileUpdateSchema.safeParse({
        fullName: "Ramesh Kumar",
        phone: "9839012345",
        gstin: "INVALID-GST",
      }).success
    ).toBe(false);

    expect(
      reviewInputSchema.safeParse({
        productId: "prod-1",
        orderNumber: "RKS-2026-1001",
        phone: "9839012345",
        rating: 5,
        title: "Great soft cotton",
        comment: "Verified genuine fabric quality from Tanda.",
        photos: ["/uploads/reviews/rev-1.jpg", "/uploads/reviews/rev-2.jpg"],
      }).success
    ).toBe(true);

    expect(
      reviewInputSchema.safeParse({
        productId: "prod-1",
        orderNumber: "RKS-2026-1001",
        phone: "9839012345",
        rating: 5,
        title: "Great soft cotton",
        comment: "Too many photos.",
        photos: ["https://a.com/1.jpg", "https://a.com/2.jpg", "https://a.com/3.jpg"],
      }).success
    ).toBe(false);

    const readRoot = (rel: string) =>
      fs.readFileSync(path.join(process.cwd(), rel), "utf8");

    const seedSql = readRoot("supabase/seed.sql");
    for (const prod of SEED_PRODUCTS) {
      expect(seedSql).toContain(`'${prod.id}'`);
    }
    for (const rev of SEED_REVIEWS) {
      expect(seedSql).toContain(`'${rev.id}'`);
    }

    const adminPage = readRoot("src/app/admin/page.tsx");
    expect(adminPage).toContain("Sync Default 14 Products");
    expect(adminPage).toContain("4-Slot Product Photos");
    expect(adminPage).toContain("Live Integration Readiness");
    expect(adminPage).toContain("WhatsApp Dispatch");
    expect(adminPage).toContain("Delete Forever");

    const cartDrawer = readRoot("src/components/CartDrawer.tsx");
    expect(cartDrawer).toContain("unlock Free Shipping");

    const catalogBrowser = readRoot("src/components/CatalogBrowser.tsx");
    expect(catalogBrowser).toContain("Load More Products");

    const wishlistClient = readRoot("src/components/WishlistClient.tsx");
    expect(wishlistClient).toContain("vs MRP today");

    const accountPage = readRoot("src/app/account/page.tsx");
    expect(accountPage).toContain("/api/account/profile");
    expect(accountPage).toContain("Set Default");
  });
});

