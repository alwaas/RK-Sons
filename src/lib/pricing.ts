import type { CartItem, Coupon, StoreSettings } from "@/types/store";

export interface CartTotals {
  subtotal: number;
  mrpTotal: number;
  productSavings: number;
  discountAmount: number;
  shippingFee: number;
  codFee: number;
  total: number;
  freeShippingRemaining: number;
  qualifiesFreeShipping: boolean;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function getDiscountPercent(price: number, mrp: number): number {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function isCodAvailableForPincode(
  pincode: string,
  settings: Pick<StoreSettings, "codEnabled" | "codAllowedPincodes">
): boolean {
  if (!settings.codEnabled) return false;
  const cleanPin = pincode.trim();
  if (!/^\d{6}$/.test(cleanPin)) return false;
  return settings.codAllowedPincodes.includes(cleanPin);
}

export function calculateCouponDiscount(
  subtotal: number,
  coupon?: Coupon | null
): { valid: boolean; discount: number; reason?: string } {
  if (!coupon) {
    return { valid: false, discount: 0, reason: "Coupon not found" };
  }
  if (!coupon.isActive) {
    return { valid: false, discount: 0, reason: "This coupon is currently inactive" };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, discount: 0, reason: "This coupon has expired" };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      discount: 0,
      reason: `Minimum order of ${formatINR(coupon.minOrderAmount)} required`,
    };
  }

  let discount =
    coupon.discountType === "percentage"
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (coupon.maxDiscount && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  if (discount > subtotal) {
    discount = subtotal;
  }

  return { valid: true, discount };
}

export function calculateCartTotals(
  items: Pick<CartItem, "price" | "mrp" | "quantity">[],
  settings: Pick<
    StoreSettings,
    "freeShippingThreshold" | "standardShippingFee" | "codFee"
  >,
  options?: {
    coupon?: Coupon | null;
    paymentMethod?: "razorpay" | "cod";
  }
): CartTotals {
  const subtotal = items.reduce(
    (sum, item) => sum + Math.max(0, item.price) * Math.max(1, item.quantity),
    0
  );
  const mrpTotal = items.reduce(
    (sum, item) =>
      sum + Math.max(item.price, item.mrp || item.price) * Math.max(1, item.quantity),
    0
  );
  const productSavings = Math.max(0, mrpTotal - subtotal);

  const couponResult = options?.coupon
    ? calculateCouponDiscount(subtotal, options.coupon)
    : { valid: false, discount: 0 };
  const discountAmount = couponResult.valid ? couponResult.discount : 0;

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const qualifiesFreeShipping =
    subtotal === 0 || subtotal >= settings.freeShippingThreshold;
  const shippingFee = qualifiesFreeShipping ? 0 : settings.standardShippingFee;
  const freeShippingRemaining = Math.max(
    0,
    settings.freeShippingThreshold - subtotal
  );

  const codFee =
    options?.paymentMethod === "cod" && subtotal > 0 ? settings.codFee : 0;
  const total = Math.max(0, afterDiscount + shippingFee + codFee);

  return {
    subtotal,
    mrpTotal,
    productSavings,
    discountAmount,
    shippingFee,
    codFee,
    total,
    freeShippingRemaining,
    qualifiesFreeShipping,
  };
}

export function buildWhatsAppUrl(phoneWithCountryCode: string, message: string): string {
  const digits = phoneWithCountryCode.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export const WHOLESALE_MIN_METERS = 8;
export const WHOLESALE_MAX_SLAB_METERS = 50;

export function getBaseWholesaleRatePerMeter(product: {
  price: number;
  categorySlug: string;
  wholesaleRatePerMeter?: number;
}): number {
  if (product.wholesaleRatePerMeter && product.wholesaleRatePerMeter > 0) {
    return product.wholesaleRatePerMeter;
  }
  const slug = product.categorySlug;
  let est = 180;
  if (slug.includes("suit")) {
    est = Math.round(product.price / 6.5);
  } else if (slug === "mens-pants") {
    est = Math.round(product.price / 1.45);
  } else if (slug === "mens-cotton-shirts") {
    est = Math.round(product.price / 2.4);
  } else if (slug === "mens-kurta-pajama") {
    est = Math.round(product.price / 4.5);
  } else {
    est = Math.round(product.price / 4.8);
  }
  const rounded = Math.max(85, Math.round(est / 5) * 5);
  return rounded;
}

export function getWholesaleTier(
  meters: number,
  baseRatePerMeter: number,
  moq = WHOLESALE_MIN_METERS
): {
  valid: boolean;
  discountPercent: number;
  tierLabel: string;
  unitRatePerMeter: number;
  lineTotal: number;
} {
  const cleanMeters = Math.max(0, Math.round(meters));
  const minRequired = Math.max(WHOLESALE_MIN_METERS, moq);
  let discountPercent = 15;
  let tierLabel = "8–19 Mtr (15% Off)";

  if (cleanMeters >= 35) {
    discountPercent = 25;
    tierLabel = "35–50+ Mtr (25% Mill Slab)";
  } else if (cleanMeters >= 20) {
    discountPercent = 20;
    tierLabel = "20–34 Mtr (20% Bulk Slab)";
  }

  const unitRatePerMeter = Math.max(
    60,
    Math.round(baseRatePerMeter * (1 - discountPercent / 100))
  );

  return {
    valid: cleanMeters >= minRequired,
    discountPercent,
    tierLabel,
    unitRatePerMeter,
    lineTotal: cleanMeters * unitRatePerMeter,
  };
}

const EXACT_PIN_CITIES: Record<string, { city: string; state: string }> = {
  "224190": { city: "Tanda", state: "Uttar Pradesh" },
  "224122": { city: "Akbarpur", state: "Uttar Pradesh" },
  "224143": { city: "Hanswar", state: "Uttar Pradesh" },
  "224145": { city: "Baskhari", state: "Uttar Pradesh" },
  "224155": { city: "Jalalpur", state: "Uttar Pradesh" },
  "224161": { city: "Katehari", state: "Uttar Pradesh" },
  "224186": { city: "Ramnagar", state: "Uttar Pradesh" },
  "224227": { city: "Mubarakpur", state: "Uttar Pradesh" },
  "224001": { city: "Ayodhya", state: "Uttar Pradesh" },
  "226001": { city: "Lucknow", state: "Uttar Pradesh" },
  "221001": { city: "Varanasi", state: "Uttar Pradesh" },
  "211001": { city: "Prayagraj", state: "Uttar Pradesh" },
  "208001": { city: "Kanpur", state: "Uttar Pradesh" },
  "201301": { city: "Noida", state: "Uttar Pradesh" },
  "110001": { city: "New Delhi", state: "Delhi" },
  "400001": { city: "Mumbai", state: "Maharashtra" },
  "560001": { city: "Bengaluru", state: "Karnataka" },
  "302001": { city: "Jaipur", state: "Rajasthan" },
  "380001": { city: "Ahmedabad", state: "Gujarat" },
  "700001": { city: "Kolkata", state: "West Bengal" },
  "800001": { city: "Patna", state: "Bihar" },
};

export function resolveIndianPincodeMeta(pincode: string): {
  city?: string;
  state?: string;
} | null {
  const clean = pincode.trim();
  if (!/^\d{6}$/.test(clean)) return null;
  if (EXACT_PIN_CITIES[clean]) return EXACT_PIN_CITIES[clean];

  const p2 = Number(clean.slice(0, 2));
  if (p2 === 11) return { state: "Delhi" };
  if (p2 >= 12 && p2 <= 13) return { state: "Haryana" };
  if (p2 >= 14 && p2 <= 16) return { state: "Punjab" };
  if (p2 === 17) return { state: "Himachal Pradesh" };
  if (p2 >= 18 && p2 <= 19) return { state: "Jammu and Kashmir" };
  if (p2 >= 20 && p2 <= 28) return { state: "Uttar Pradesh" };
  if (p2 >= 30 && p2 <= 34) return { state: "Rajasthan" };
  if (p2 >= 36 && p2 <= 39) return { state: "Gujarat" };
  if (p2 >= 40 && p2 <= 44) return { state: "Maharashtra" };
  if (p2 >= 45 && p2 <= 48) return { state: "Madhya Pradesh" };
  if (p2 === 49) return { state: "Chhattisgarh" };
  if (p2 >= 50 && p2 <= 53) return { state: "Telangana" };
  if (p2 >= 56 && p2 <= 59) return { state: "Karnataka" };
  if (p2 >= 60 && p2 <= 64) return { state: "Tamil Nadu" };
  if (p2 >= 67 && p2 <= 69) return { state: "Kerala" };
  if (p2 >= 70 && p2 <= 74) return { state: "West Bengal" };
  if (p2 >= 75 && p2 <= 77) return { state: "Odisha" };
  if (p2 === 78) return { state: "Assam" };
  if (p2 >= 80 && p2 <= 85) return { state: "Bihar" };
  return null;
}

