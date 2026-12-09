# R K & Sons — QA & Verification Report

**Tested Build:** Next.js `16.5.1` (Turbopack, App Router + TypeScript)
**Test Date:** 2026-12-08

---

## 1. Automated Checks (Observed Results)

| Check | Command | Result |
|---|---|---|
| TypeScript Strict Check | `npm run typecheck` | **Passed** (0 errors) |
| ESLint | `npm run lint` (`eslint src tests`) | **Passed** (0 warnings or errors) |
| Unit & Component Suite | `npm test` (Vitest) | **Passed** (`48 passed (48)` across 5 suites: `tests/store-logic.test.ts` [26], `tests/api-handlers.test.ts` [8], `tests/auth-and-admin-apis.test.ts` [4], `tests/lib-modules.test.ts` [6], `tests/components.test.tsx` [4, `jsdom` + `@testing-library/react`] — covering Pricing/COD/Coupons/Wholesale, Security/XSS/Magic-Bytes/Webhooks, Storefront/Auth/Contact/Newsletter/Admin CRUD API Routes, Email/Analytics/SEO/GST Split/Sitemap/Robots/Manifest, interactive React DOM UI flows, and zero-byte file & security-gate structural audits) |
| Production Dependencies Audit | `npm audit --omit=dev` | **Passed** (`0` vulnerabilities after upgrading `next@^16.5.1`, `eslint-config-next@^16.5.1`, `zod@^4.6.7`) |
| Production Bundle | `npm run build` | **Passed** (`✓ Compiled successfully in 2.4s`, `87/87` static pages generated via Turbopack) |
| Live SSR & Route Probe | `verify-ssr.mjs` & `qa-probe.mjs` on `next start` | **Passed** (`25` routes/assets returned `200 OK`, SSR `/wholesale` renders catalog + HSN GST + Bilty rules with zero loading fallback, `1200×630` `og-preview.jpg` + `twitter:card` verified, showroom/customer trust photos verified, PDP 4-angle gallery + `Verified Customer Reviews` + `AggregateRating` + `BreadcrumbList` verified, `/api/orders/track` courier metadata verified) |
| Headless Chrome Mobile Check | `mobile-layout-check.mjs` (`360x800` & `320x568`) | **Passed** (`0px` horizontal overflow across all 9 key routes; `bagRight: 350 @ 360px`, `bagRight: 310 @ 320px`) |

---

## 2. Verified Functional Flows & Bug Fixed During Ralph Loop

### Bug Caught & Fixed During Live QA
- **Issue:** During live E2E checkout testing of women's unstitched suit sets (`"Unstitched 3-Pc Set (2.5m + 2.5m + 2.25m)"` — 42 characters), `checkoutItemSchema` in `src/lib/validation.ts` had `max(40)`, rejecting valid suit orders with HTTP 400.
- **Fix:** Updated `size` max length to `80` and `color` max length to `60` in `src/lib/validation.ts` and `src/app/api/orders/route.ts`, added regression coverage in `tests/store-logic.test.ts`, and re-verified full build + live E2E probe.

### Verified User & Admin Flows
- **Storefront & SEO Routes (32 checked):** `/`, `/shop`, `/mens-pants`, `/mens-cotton-shirts`, `/mens-kurta-pajama`, `/unstitched-cotton-suit-material`, `/unstitched-rayon-suit-material`, `/bedsheets`, `/home-furnishings`, `/products/[slug]`, `/cart`, `/wishlist`, `/combos`, `/wholesale`, `/checkout`, `/orders`, `/login`, `/account`, `/about`, `/contact`, `/shipping-policy`, `/return-policy`, `/privacy-policy`, `/terms`, `/faq`, `/guides`, `/admin`, `/sitemap.xml`, `/robots.txt`, `/api/feed.xml`, `/api/health`, `/manifest.webmanifest` all returned `200 OK`; unknown routes return `404`.
- **Wholesale / Bulk Orders (8 – 50 Mtr MOQ):** Verified `POST /api/wholesale` rejects `< 8 Mtr` (`400`), accepts `>= 8 Mtr` (`201` generating `RKS-WS-...`), verifies `GET /api/wholesale` quote tracking (`200` matching phone / `403` wrong phone), and supports Admin `PATCH` / `DELETE` / CSV export via `/api/admin/wholesale`.
- **Customer Order Self-Cancel:** Verified `POST /api/orders/cancel` cancels `pending` orders cleanly and restores stock.
- **Verified Buyer Reviews & Admin Moderation:** Verified `/api/reviews` rejects mismatched order phone (`400`/`403`), publishes reviews matching Order Number + Phone containing `productId` (`201`), surfaces them on `GET /api/reviews`, and supports Admin hide/delete (`PATCH`/`DELETE /api/admin/reviews`).
- **Custom Tailoring Note & XML Catalog Feed:** Verified `customNote` persists through `POST /api/orders` onto order line items, and `/api/feed.xml` outputs valid Google Merchant / Meta `<rss>` XML with INR pricing.
- **Shipping & Tanda COD Rules:** Verified `₹70` shipping below `₹999`, `₹0` (Free) at/above `₹999`, COD accepted for Tanda `224190` and rejected (`400`) outside Tanda (`226001` / `110001`).
- **Coupons:** Verified `RKS10` minimum-order check (`₹1,499`), 10% calculation, and ₹350 cap.
- **Checkout & Idempotency:** Verified duplicate `idempotencyKey` returns the existing order without creating duplicate entries, and Razorpay verification updates payment status cleanly.
- **Order Tracking:** Verified `/api/orders/track` returns order details when Order Number + matching 10-digit phone match, and returns `403` on phone mismatch.
- **Admin Security & Operations:** Unauthenticated `/api/admin/overview` returns `403`; authenticated Admin login sets HTTP-only cookie and unlocks overview, product CRUD, order updates, Orders CSV & Inventory CSV exports (`/api/admin/orders/export`, `/api/admin/products/export`), settings, coupons, and queries.
- **Security Headers:** Confirmed `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy` on live responses.

---

## 3. Responsive, Accessibility & Cross-Browser Notes
- **Responsive Design:** Mobile-first grid (`320px` 2-col product cards, sticky mobile bottom bar & PDP sticky Add-to-Cart bar) scaling cleanly to desktop (`1920px`).
- **Accessibility:** Keyboard focus rings (`:focus-visible`), `aria-label` on icon buttons, `role="dialog"` / `aria-modal="true"` on zoom/size-chart/menu drawers, high-contrast Maroon (`#6B1D2F`) on Ivory (`#FAF7F2`) palette.
- **Manual Browser Recommendation:** Before final live launch with real Razorpay Live keys, verify the live Razorpay modal in Safari iOS, Chrome Android, Firefox, and Edge on a deployed Vercel preview URL.
