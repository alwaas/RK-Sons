# R K & Sons — Senior Full-Stack & E-Commerce Website Audit Report

**Audit Date:** 2026-12-01
**Audited Codebase:** `d:\Projects\RK&Sons` (Next.js `15.5.29` App Router, TypeScript, Tailwind CSS)

---

## Executive Summary & Remediation Status

All **5 Critical/High** blockers and **6 Medium/SEO/Performance** items identified in this audit have now been **implemented and verified**:

| ID | Finding | Status | Implementation |
|---|---|---|---|
| **C1** | Incomplete Supabase DB wiring | **Fixed** | All `db` methods (`settings`, `coupons`, `banners`, `orders`, `queries`, `newsletter`, `profiles`/`auth`, `addresses`, `cart/wishlist` sync) now read/write Supabase PostgreSQL & Auth when env vars are set (`src/lib/db/index.ts`, `supabase/schema.sql`). |
| **C2** | Unverified password reset | **Fixed** | Replaced direct reset with a 2-step 6-digit OTP + HMAC signed 10-minute `resetToken` flow (`src/app/api/auth/reset/route.ts`, `src/app/login/page.tsx`, `src/lib/email.ts`). |
| **C3** | Order Success PII exposure | **Fixed** | Added HMAC `receiptToken` verification on `/order-success` (`src/lib/security.ts`, `src/app/order-success/page.tsx`). |
| **C4** | Missing stock rollback & Razorpay webhook | **Fixed** | Added idempotent stock rollback on failed/cancelled/refunded orders + `POST /api/webhooks/razorpay` (`src/app/api/webhooks/razorpay/route.ts`). |
| **C5** | Workspace file truncation & missing Git history | **Fixed** | Restored all files, verified 0 zero-byte files, and initialized `.git` commit history. |
| **M2** | SVG upload XSS risk | **Fixed** | Restricted `/api/admin/upload` to raster formats (`image/jpeg`, `image/png`, `image/webp`). |
| **M4** | Admin UX gaps | **Fixed** | Added Admin Logout button, Banners management tab (`/api/admin/banners`), `sizeChartType` selector, and multi-image/variant preservation in `src/app/admin/page.tsx`. |
| **M5** | Cross-device cart/wishlist sync | **Fixed** | Added `/api/account/sync` and automatic merge/sync in `StoreProvider.tsx`. |
| **M6** | Variant-level stock decrement | **Fixed** | `createOrder` & stock rollback now adjust both `product.stock` and matching color `variants[i].stock`. |
| **P1** | Source image weight (`811 KB` / `659 KB`) | **Fixed** | Compressed `hero-banner.jpg` (`111 KB`) and `mens-pants.jpg` (`63 KB`) via `sharp`. |
| **S1** | `/guides` missing from `sitemap.xml` | **Fixed** | Added `/guides` to `src/app/sitemap.ts`. |
| **E1** | Checkout trust & catalog price filters | **Fixed** | Added price-range chips in `CatalogBrowser.tsx`, plus UPI trust pills and delivery estimates on `/checkout`. |

### Remaining Long-Term Recommendations (Operational)
- **M1 (`npm audit --omit=dev`):** Currently reports 3 production dependency advisories (1 moderate in `next`/`postcss`, 1 high transitive in `postcss` via `next`, 1 high in `zod <4.6.6`), all requiring major semver upgrades (`next@16.4.6`, `zod@4.6.7`). Schedule during the next dedicated major-version upgrade window with regression testing.
- **M3 (Distributed Rate Limiting):** Replace in-memory `RATE_LIMIT_MAP` with Upstash Redis / Vercel KV when scaling across high-concurrency regions.
