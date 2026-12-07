export type Department = "men" | "women" | "home";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentMethod = "razorpay" | "cod";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "cod_pending";

export interface Category {
  id: string;
  name: string;
  nameHi: string;
  slug: string;
  route: string;
  department: Department;
  description: string;
  imageUrl: string;
  sortOrder: number;
}

export interface ProductVariant {
  colorName: string;
  colorHex: string;
  skuSuffix: string;
  stock: number;
  imageUrl?: string;
}

export interface Product {
  id: string;
  title: string;
  titleHi?: string;
  slug: string;
  sku: string;
  categorySlug: string;
  categoryName: string;
  department: Department;
  price: number;
  mrp: number;
  fabric: string;
  fabricDetails: string;
  careInstructions: string;
  shortDescription: string;
  description: string;
  images: string[];
  sizes: string[];
  sizeChartType?: "mens-shirt" | "mens-pant" | "mens-kurta" | "unstitched-suit" | "bedsheet" | "none";
  variants: ProductVariant[];
  stock: number;
  tags: string[];
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isActive: boolean;
  deliveryDaysMin: number;
  deliveryDaysMax: number;
  wholesaleMoqMeters?: number;
  wholesaleRatePerMeter?: number;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  title: string;
  sku: string;
  image: string;
  price: number;
  mrp: number;
  fabric: string;
  size: string;
  color: string;
  quantity: number;
  department: Department;
  customNote?: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  orderNumber: string;
  reviewerName: string;
  rating: number;
  title: string;
  comment: string;
  photos?: string[];
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: "percentage" | "flat";
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  isActive: boolean;
  expiresAt?: string;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  email?: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: ShippingAddress;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  codFee: number;
  discountAmount: number;
  total: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  orderStatus: OrderStatus;
  trackingNumber?: string;
  trackingUrl?: string;
  notes?: string;
  idempotencyKey?: string;
  stockRestored?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  brandName: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  whatsappPrimary: string;
  whatsappWomen: string;
  phoneMen: string;
  phoneWomen: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  codEnabled: boolean;
  codAllowedPincodes: string[];
  codFee: number;
  announcementText: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroCtaLink: string;
  promoBannerTitle: string;
  promoBannerSubtitle: string;
  promoBannerCode: string;
  promoBannerActive: boolean;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  imageUrl: string;
  placement: "hero" | "mid-page" | "festival";
  isActive: boolean;
  sortOrder: number;
}

export interface ContactQuery {
  id: string;
  name: string;
  phone: string;
  email?: string;
  department: "men" | "women" | "home" | "order";
  subject: string;
  message: string;
  status: "new" | "in-progress" | "resolved";
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  businessName?: string;
  gstin?: string;
  role: "customer" | "admin";
  passwordHash?: string;
  addresses: SavedAddress[];
  wishlist: string[];
  cart?: CartItem[];
  createdAt: string;
}

export interface SavedAddress extends ShippingAddress {
  id: string;
  label: string;
  isDefault: boolean;
}

export type WholesaleInquiryStatus =
  | "new"
  | "quoted"
  | "confirmed"
  | "dispatched"
  | "closed";

export interface WholesaleInquiryItem {
  productId: string;
  slug: string;
  title: string;
  sku: string;
  fabric: string;
  colorMix: string;
  meters: number;
  unitRatePerMeter: number;
  tierLabel: string;
  lineTotal: number;
}

export interface WholesaleInquiry {
  id: string;
  inquiryNumber: string;
  businessName: string;
  contactName: string;
  phone: string;
  email?: string;
  gstin?: string;
  city: string;
  state: string;
  pincode: string;
  department: "all" | Department | "wedding";
  transportPreference: string;
  items: WholesaleInquiryItem[];
  totalMeters: number;
  estimatedTotal: number;
  quotedTotal?: number;
  notes?: string;
  adminNotes?: string;
  status: WholesaleInquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export type ReturnRequestAction = "return" | "exchange";
export type ReturnRequestStatus =
  | "requested"
  | "approved"
  | "pickup-scheduled"
  | "completed"
  | "rejected";

export interface ReturnRequest {
  id: string;
  requestNumber: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  action: ReturnRequestAction;
  reason: string;
  details: string;
  status: ReturnRequestStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductQuestion {
  id: string;
  productId: string;
  askerName: string;
  askerPhone?: string;
  question: string;
  answer?: string;
  isApproved: boolean;
  createdAt: string;
  answeredAt?: string;
}

export interface StockNotification {
  id: string;
  productId: string;
  productTitle: string;
  color?: string;
  contact: string;
  status: "waiting" | "notified";
  createdAt: string;
}

