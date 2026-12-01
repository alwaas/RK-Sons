# R K & Sons — Security Checklist

- [x] **Security Headers (`next.config.ts`):** `Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`
- [x] **No Secrets in Client Code:** `RAZORPAY_KEY_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_API_SECRET`, `RESEND_API_KEY`, and `SESSION_SECRET` are strictly server-only
- [x] **Server-Side Validation:** Zod schemas validate every checkout, contact, signup, login, address, and product creation request (`src/lib/validation.ts`)
- [x] **Authoritative Pricing & COD Enforcement:** Checkout API ignores client totals and recomputes subtotal, coupon discount, ₹999 free shipping threshold, and Tanda-only COD eligibility server-side
- [x] **Rate Limiting:** Applied on `/api/auth/login`, `/api/auth/signup`, `/api/auth/reset`, `/api/orders`, `/api/orders/cancel`, `/api/reviews`, `/api/wholesale`, `/api/contact`, and `/api/newsletter`
- [x] **Order-Verified Reviews & Wholesale Validation:** Reviews require matching Order Number + Phone containing the purchased `productId`; Wholesale Desk validates 15-char GSTIN format & enforces minimum 8 Metres MOQ server-side
- [x] **Customer Cancellation & Variant Stock:** `/api/orders/cancel` permits cancellation only for `pending` orders after owner/phone verification and atomically restores variant + product stock
- [x] **Input Sanitization:** HTML tags and control characters stripped (`sanitizeText`, `sanitizeSlug`)
- [x] **Authentication & Role Guard:** Passwords hashed with `bcryptjs`; HTTP-only `SameSite=Lax` HMAC-SHA256 signed session cookies; `/api/admin/*` and `/api/products` mutations require `role === "admin"`
- [x] **Payment Security:** Razorpay HMAC-SHA256 signature verification (`/api/orders/verify`); zero card/UPI details stored on server; idempotency keys prevent duplicate orders
- [x] **Supabase RLS:** Row Level Security enabled across all tables in `supabase/schema.sql`

## Before Production Launch
- [ ] Generate a unique 32+ character `SESSION_SECRET` in Vercel
- [ ] Replace default `ADMIN_PASSWORD` (`RkSons@Tanda2026`) with a strong store-specific password
- [ ] Run `npm audit` periodically and update dependencies
