import { describe, expect, it } from "vitest";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import {
  calculateCartTotals,
  calculateCouponDiscount,
  formatINR,
  getDiscountPercent,
  isCodAvailableForPincode,
} from "@/lib/pricing";
import {
  checkRateLimit,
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
import { createOrderSchema, contactQuerySchema, reviewInputSchema } from "@/lib/validation";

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
});

