import { z } from "zod";

export const indianPhoneRegex = /^[6-9]\d{9}$/;
export const indianPincodeRegex = /^[1-9]\d{5}$/;

export const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter full name").max(80),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .refine((v) => indianPhoneRegex.test(v), {
      message: "Enter a valid 10-digit Indian mobile number",
    }),
  email: z
    .string()
    .trim()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  line1: z.string().trim().min(5, "Enter house/street address").max(160),
  line2: z.string().trim().max(120).optional().or(z.literal("")),
  landmark: z.string().trim().max(100).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter city/town").max(60),
  state: z.string().trim().min(2, "Select state").max(60),
  pincode: z
    .string()
    .trim()
    .refine((v) => indianPincodeRegex.test(v), {
      message: "Enter a valid 6-digit Indian PIN code",
    }),
});

export const checkoutItemSchema = z.object({
  productId: z.string().min(1),
  size: z.string().min(1).max(80),
  color: z.string().min(1).max(60),
  quantity: z.number().int().min(1).max(25),
  customNote: z.string().trim().max(120).optional().or(z.literal("")),
});

export const createOrderSchema = z.object({
  shippingAddress: shippingAddressSchema,
  items: z.array(checkoutItemSchema).min(1, "Your cart is empty"),
  couponCode: z.string().trim().max(30).optional().or(z.literal("")),
  paymentMethod: z.enum(["razorpay", "cod"]),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  idempotencyKey: z.string().trim().min(8).max(80),
});

export const contactQuerySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .refine((v) => indianPhoneRegex.test(v), {
      message: "Enter a valid 10-digit mobile number",
    }),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  department: z.enum(["men", "women", "home", "order"]),
  subject: z.string().trim().min(3, "Enter a subject").max(120),
  message: z.string().trim().min(8, "Please write your message").max(1000),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .refine((v) => indianPhoneRegex.test(v), {
      message: "Enter a valid 10-digit Indian mobile number",
    }),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

export const productInputSchema = z.object({
  title: z.string().trim().min(3).max(150),
  titleHi: z.string().trim().max(150).optional().or(z.literal("")),
  slug: z.string().trim().min(3).max(160).optional(),
  sku: z.string().trim().min(2).max(50),
  categorySlug: z.string().trim().min(2),
  price: z.number().int().min(1),
  mrp: z.number().int().min(1),
  fabric: z.string().trim().min(2).max(80),
  fabricDetails: z.string().trim().max(400).optional().or(z.literal("")),
  careInstructions: z.string().trim().max(300).optional().or(z.literal("")),
  shortDescription: z.string().trim().min(5).max(260),
  description: z.string().trim().min(10).max(2500),
  images: z.array(z.string().min(1)).min(1),
  sizes: z.array(z.string().min(1)).min(1),
  sizeChartType: z
    .enum(["mens-shirt", "mens-pant", "mens-kurta", "unstitched-suit", "bedsheet", "none"])
    .optional(),
  variants: z
    .array(
      z.object({
        colorName: z.string().min(1),
        colorHex: z.string().min(4),
        skuSuffix: z.string().min(1),
        stock: z.number().int().min(0),
      })
    )
    .min(1),
  stock: z.number().int().min(0),
  tags: z.array(z.string()).default([]),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isActive: z.boolean().default(true),
  wholesaleMoqMeters: z.number().int().min(8).max(50).optional(),
  wholesaleRatePerMeter: z.number().int().min(20).max(5000).optional(),
});

export const reviewInputSchema = z.object({
  productId: z.string().min(1),
  orderNumber: z.string().trim().min(4).max(30),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .refine((v) => indianPhoneRegex.test(v), {
      message: "Enter the 10-digit mobile number used for your order",
    }),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, "Enter a short review headline").max(100),
  comment: z.string().trim().min(10, "Please share a few words about the fabric/fit").max(600),
  photos: z
    .array(z.string().trim().min(1).max(400))
    .max(2, "You can attach up to 2 photos")
    .optional(),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .refine((v) => indianPhoneRegex.test(v), {
      message: "Enter a valid 10-digit Indian mobile number",
    }),
  businessName: z.string().trim().max(100).optional().or(z.literal("")),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => !v || gstinRegex.test(v), {
      message: "Enter a valid 15-character GSTIN or leave blank",
    })
    .optional()
    .or(z.literal("")),
});

export const savedAddressSchema = shippingAddressSchema.extend({
  label: z.string().trim().min(2, "Enter address label (e.g. Home, Shop)").max(30),
  isDefault: z.boolean().default(false),
});

export const customerCancelOrderSchema = z.object({
  orderNumber: z.string().trim().min(4).max(30),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .refine((v) => indianPhoneRegex.test(v), {
      message: "Enter the 10-digit checkout mobile number",
    }),
  reason: z.string().trim().max(200).optional().or(z.literal("")),
});

export const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const wholesaleInquirySchema = z.object({
  businessName: z.string().trim().min(2, "Enter shop, boutique or family name").max(100),
  contactName: z.string().trim().min(2, "Enter contact person name").max(80),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .refine((v) => indianPhoneRegex.test(v), {
      message: "Enter a valid 10-digit Indian mobile number",
    }),
  email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => !v || gstinRegex.test(v), {
      message: "Enter a valid 15-character GSTIN or leave blank",
    })
    .optional()
    .or(z.literal("")),
  city: z.string().trim().min(2, "Enter delivery city/town").max(60),
  state: z.string().trim().min(2, "Select delivery state").max(60),
  pincode: z
    .string()
    .trim()
    .refine((v) => indianPincodeRegex.test(v), {
      message: "Enter a valid 6-digit Indian PIN code",
    }),
  department: z.enum(["all", "men", "women", "home", "wedding"]),
  transportPreference: z.string().trim().min(2).max(80),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        colorMix: z.string().trim().min(1).max(80),
        meters: z
          .number()
          .int()
          .min(8, "Minimum wholesale order is 8 Metres per fabric")
          .max(500, "For orders above 500 Metres per item, contact directly on WhatsApp"),
      })
    )
    .min(1, "Add at least one fabric (min 8 Mtr) to your wholesale estimate"),
});

export const returnRequestSchema = z.object({
  orderNumber: z.string().trim().min(4, "Order number is required").max(40),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .refine((v) => indianPhoneRegex.test(v), {
      message: "Enter the 10-digit checkout mobile number",
    }),
  action: z.enum(["return", "exchange"]),
  reason: z.string().trim().min(3, "Select or enter a reason").max(120),
  details: z
    .string()
    .trim()
    .min(10, "Please describe the issue or requested exchange size/color")
    .max(600),
});

export const productQuestionSchema = z.object({
  productId: z.string().min(1),
  askerName: z.string().trim().min(2, "Enter your name").max(80),
  askerPhone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .refine((v) => !v || indianPhoneRegex.test(v), {
      message: "Enter a valid 10-digit WhatsApp number or leave blank",
    })
    .optional()
    .or(z.literal("")),
  question: z
    .string()
    .trim()
    .min(8, "Please write a clear question about fabric, cut, or care")
    .max(400),
});

export const stockNotifySchema = z.object({
  productId: z.string().min(1),
  color: z.string().trim().max(60).optional().or(z.literal("")),
  contact: z
    .string()
    .trim()
    .refine(
      (v) => {
        const digits = v.replace(/\D/g, "").slice(-10);
        const isPhone = indianPhoneRegex.test(digits);
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        return isPhone || isEmail;
      },
      {
        message: "Enter a valid 10-digit WhatsApp/mobile number or email address",
      }
    ),
});

