import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import { tUi } from "@/lib/i18n";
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
});

