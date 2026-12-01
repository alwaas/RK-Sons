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

