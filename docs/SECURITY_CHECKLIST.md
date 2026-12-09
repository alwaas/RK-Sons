# R K & Sons — Security Checklist

- [x] **Security Headers (`next.config.ts`):** `Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and hardened `Content-Security-Policy` (without `'unsafe-eval'`, with `frame-ancestors 'self'`)
- [x] **No Secrets in Client Code:** `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_API_SECRET`, `RESEND_API_KEY`, and `SESSION_SECRET` are strictly server-only; production builds generate unpredictable runtime fallback keys when `SESSION_SECRET` is omitted and hide demo admin password hints
- [x] **Server-Side Validation & Image Magic-Byte Verification:** Zod schemas (`src/lib/validation.ts`), safe account cart/wishlist sync sanitization (`/api/account/sync`), and binary JPEG/PNG/WebP header signature checks (`detectImageExtension`) on `/api/admin/upload`
- [x] **CSV Formula & HTML Email Safety:** All 4 admin CSV exports neutralize formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`) via `sanitizeCsvCell`, email templates escape interpolated values via `escapeHtml`, and courier `trackingUrl` / banner links validate HTTP(S)/relative schemes
- [x] **Authoritative Pricing, COD & Payment Replay Binding:** Checkout ignores client totals; `/api/orders/verify` binds `order.razorpayOrderId` strictly, blocks tampering on finalized orders, and enforces `RAZORPAY_KEY_SECRET` verification
- [x] **Rate Limiting:** Applied on `/api/auth/login`, `/api/auth/signup`, `/api/auth/reset` (including per-email OTP limits), `/api/orders`, `/api/orders/verify`, `/api/orders/track`, `/api/orders/cancel`, `/api/coupons/validate`, `/api/reviews`, `/api/wholesale`, `/api/account/sync`, `/api/admin/upload`, `/api/contact`, and `/api/newsletter` (with periodic expired-entry pruning)
- [x] **Order-Verified Reviews & Wholesale Validation:** Reviews require matching Order Number + Phone containing the purchased `productId`; Wholesale Desk validates 15-char GSTIN format & enforces minimum 8 Metres MOQ server-side
- [x] **Customer Cancellation & Variant Stock:** `/api/orders/cancel` permits cancellation only for unpaid `pending` orders after owner/phone verification and atomically restores variant + product stock
- [x] **Input Sanitization & DB Safety:** HTML tags and control characters stripped (`sanitizeText`, `sanitizeSlug`), PostgREST `.or()` order lookup sanitized, and `crypto.randomInt` used for 6-digit order/wholesale identifiers
- [x] **Authentication & Role Guard:** Passwords hashed with `bcryptjs`; HTTP-only `SameSite=Lax` HMAC-SHA256 signed session cookies; `/api/admin/*` and `/api/products` mutations require `role === "admin"`
- [x] **Payment Security:** Razorpay HMAC-SHA256 signature verification (`/api/orders/verify` + webhook `/api/webhooks/razorpay` requiring `RAZORPAY_WEBHOOK_SECRET`); zero card/UPI details stored on server; idempotency keys prevent duplicate orders
- [x] **Supabase RLS:** Row Level Security enabled across all tables in `supabase/schema.sql`

## Before Production Launch
- [ ] Generate a unique 32+ character `SESSION_SECRET` in Vercel
- [ ] Set a strong store-specific `ADMIN_PASSWORD` and `RAZORPAY_WEBHOOK_SECRET`
- [x] Run `npm audit` periodically and upgrade major dependencies (`next@16.5.1`, `eslint-config-next@16.5.1`, `zod@4.6.7` upgraded; `npm audit --omit=dev` = `0 vulnerabilities`)
