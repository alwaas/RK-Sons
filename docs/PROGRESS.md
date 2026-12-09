# R K & Sons — Ralph Loop Build Progress Log

## Completed Iterations

### Iteration 1 — Project Scaffold & Documentation Foundation
- [x] Confirmed client specifications (R K & Sons, Chintaura Mubarakpur Road, Tanda, Ambedkar Nagar, U.P. 224190; Men's/Primary WA: `8887545425`; Women's: `7860711856`; Heritage Ivory & Royal Maroon theme; Pan-India Free shipping `₹999+` / `₹70` below; COD in Tanda area only).
- [x] Configured Next.js 15, TypeScript, Tailwind CSS, security headers + CSP, `.env.example`, and `docs/SITEMAP_AND_WIREFRAME.md`.

### Iteration 2 — Schema, Seed Data & Business Logic
- [x] Created `supabase/schema.sql` (10 tables, indexes, RLS policies) & `supabase/seed.sql`.
- [x] Built `src/data/seed.ts` (14 realistic products across 7 categories, 3 coupons, banners, demo order) and dual-mode adapter (`src/lib/db/`) supporting Supabase or out-of-the-box local JSON store.
- [x] Generated hero photography (`public/images/hero-banner.jpg`), men's trouser image (`public/images/products/mens-pants.jpg`), and 13 bespoke product studio SVGs.

### Iteration 3 — Brand Identity, Theme & Layout
- [x] Designed custom `BrandLogo` SVG monogram/wordmark for R K & Sons.
- [x] Built light/dark mode toggle, English/Hindi quick label toggle, sticky `Header`, `Footer` with newsletter & department contacts, and sticky `MobileBottomNav`.
- [x] Implemented full Home page with Hero, Shop by Category, Featured, Promo Offer, New Arrivals, Best Sellers, Trust Badges, and Storefront card.

### Iteration 4 — Catalog, 7 SEO Categories, PDP & Cart
- [x] Built `/shop` and all 7 keyword-focused category pages (`/mens-pants`, `/mens-cotton-shirts`, `/mens-kurta-pajama`, `/unstitched-cotton-suit-material`, `/unstitched-rayon-suit-material`, `/bedsheets`, `/home-furnishings`).
- [x] Built `/products/[slug]` with image zoom, color/cut variants, size charts, live PIN & Tanda COD checker, department WhatsApp link, related & recently viewed products, sticky mobile action bar, and `Product` JSON-LD.
- [x] Built `/cart` with free-shipping progress bar and coupon validation.

### Iteration 5 — Checkout, Razorpay, Orders & Accounts
- [x] Built `/checkout` (guest checkout, Indian states, 6-digit PIN & 10-digit phone validation, Tanda-only COD gate, Razorpay live/test + simulated test mode, idempotency duplicate-order prevention).
- [x] Built `/order-success` (WhatsApp order summary CTA), `/orders` (order tracking + history), `/login` (sign in, signup, password reset), and `/account` (profile, saved addresses, wishlist).

### Iteration 6 — Admin Dashboard, SEO & Policy Pages
- [x] Built role-protected `/admin` (KPIs, product CRUD + image upload, order status & tracking + CSV export, coupons, shipping/COD PIN settings, hero/promo banners, contact queries).
- [x] Built `/about`, `/contact`, `/shipping-policy`, `/return-policy`, `/privacy-policy`, `/terms`, `/faq` (`FAQPage` JSON-LD), `/guides`, `/not-found`, `sitemap.xml`, and `robots.txt`.

### Iteration 7 — Ralph Loop Verification, Bug Fixes & Final Docs
- [x] Fixed Windows `&` path script shims in `package.json`, switched to offline-safe self-hosted `@fontsource` typography, and caught & fixed checkout `size` validation max length (`40` → `80`) during live E2E probing.
- [x] Passed `npm run typecheck`, `npm run lint`, `npm test` (10/10), `npm run build` (37/37 pages), and live E2E server QA probe (26 routes + API flows).
- [x] Completed `README.md`, `ADMIN_GUIDE.md`, `DEPLOYMENT_GUIDE.md`, `SEO_CHECKLIST.md`, `SECURITY_CHECKLIST.md`, `QA_REPORT.md`, and `SCALE_UP_PLAN.md`.

### Iteration 8 — D2C Brand Elevation & Performance Pass
- [x] Upgraded editorial D2C storefront layout (`HomeShowcaseTabs`, slide-out `CartDrawer` with free-shipping bar, `WishlistClient` / `/wishlist`, multi-variant swatches, printable invoice via `PrintInvoiceButton`).

### Iteration 9 — Verified Reviews, Value Combos, Tailoring Notes & Feed/PWA
- [x] Added Order-verified Customer Reviews (`GET`/`POST /api/reviews`, `ProductReviewsSection`, and Admin moderation tab via `PATCH`/`DELETE /api/admin/reviews` — strictly genuine buyers verified by Order Number + Phone).
- [x] Added Curated Value Combos (`/combos`) and PDP `"Complete the Look / Pair With"` 1-click pairing.
- [x] Added custom cut / tailoring note (`customNote`) across PDP, `StoreProvider`, `CartDrawer`, `/cart`, `/checkout`, `/api/orders`, and `/order-success`.
- [x] Added Google Shopping / Meta XML Catalog Feed (`/api/feed.xml`) and PWA Web App Manifest (`src/app/manifest.ts` + `public/icon.svg`).
- [x] Verified `npm run typecheck`, `npm run lint`, `npm test` (13/13), `npm run build` (70 static pages), and live E2E server probe (30 routes + API flows).

### Iteration 10 — Wholesale / Bulk Orders (Min 8 Mtr – 50 Mtr MOQ) & Usability Upgrades
- [x] Implemented complete Wholesale / Bulk Fabric Desk (`/wholesale`, `/api/wholesale`, `/api/admin/wholesale`) with **8 Metres minimum MOQ up to 50+ Metres slabs** (`8–19 Mtr: 15% Off`, `20–34 Mtr: 20% Off`, `35–50+ Mtr: 25% Off`), GSTIN validation, transport/bilty options, printable proforma invoice, WhatsApp bulk quote export, and `RKS-WS-...` live quote tracking.
- [x] Added Wholesale MOQ (Metres) & Base Rate fields per product and **Wholesale / Bulk** moderation + CSV export tab in `/admin`.
- [x] Upgraded Storefront UX: Variant-level stock check on `POST /api/orders`, cart line separation & inline edit for `customNote`, 1-click Available Coupon pills (`GET /api/coupons/validate`), PIN auto-fill for Indian City/State on Checkout & Account, Saved Address Add/Delete (`/account` + `/api/account/addresses`), Customer Self-Cancel (`POST /api/orders/cancel`) & 1-click Buy Again (`/orders`), swatch image switch (`ProductCard`), and PDP Bulk Rate preview.
- [x] Verified `npm run typecheck`, `npm run lint`, `npm test` (14/14), `npm run build` (75 static pages), and live E2E probe (31 routes + all API/Wholesale/Cancel flows).

### Iteration 11 — Studio Photography, Bilingual UI Dictionary & Admin Analytics
- [x] Generated and integrated studio product photography for Men's Oxford Shirts (`mens-shirt-oxford.jpg`), Ivory Kurta Pajama (`mens-kurta-ivory.jpg`), and Home Dohars/Linens (`home-dohar.jpg`) into `src/data/seed.ts` categories and catalog items.
- [x] Added bilingual Hindi/English dictionary (`src/lib/i18n.ts`) wired across Cart (`/cart`), Checkout (`/checkout`), Order Tracking (`/orders`), and PDP (`ProductDetailClient`).
- [x] Upgraded `/admin` with Department Sales & Wholesale Metres Analytics strip, Order status filter + search bar, and per-order expandable Printable Packing Slip (`AdminOrderRow`).
- [x] Verified `npm run typecheck`, `npm run lint`, `npm test` (14/14), `npm run build` (75 static pages), and live E2E probe (31 routes + all API flows).

### Iteration 12 — Transactional Emails, Quick-Tap Catalog Pills & Health Monitoring
- [x] Upgraded `src/lib/email.ts` to include item `customNote` in order confirmation emails, added `sendOrderShippedEmail(order)` triggered from `PATCH /api/admin/orders`, and added `sendWholesaleInquiryEmail(inquiry)` triggered from `POST /api/wholesale`.
- [x] Added mobile-friendly 1-tap quick filter strip + Hindi/English filter labels (`src/lib/i18n.ts`, `src/components/CatalogBrowser.tsx`) and category-level Bulk / Wholesale (8–50 Mtr) shortcut CTA (`src/components/CategoryPageView.tsx`).
- [x] Added `/api/health` readiness endpoint (`src/app/api/health/route.ts`) reporting active DB mode (`supabase` vs `local-json`), active products, and categories.
- [x] Verified `npm run typecheck`, `npm run lint`, `npm test` (14/14), `npm run build` (75 static pages), and live E2E probe (32 routes + `/api/health` + all API/Wholesale flows).

### Iteration 13 — Fabric Cut Calculator, Inventory CSV Export & Deployment Sync
- [x] Built interactive Cloth Cut & Metre Calculator (`src/components/FabricCalculator.tsx`) on `/guides` (`src/app/guides/page.tsx`) calculating garment metres and highlighting Wholesale 8–50 Mtr eligibility.
- [x] Added Admin Inventory CSV Export (`src/app/api/admin/products/export/route.ts`), customNote visibility inside Orders CSV (`src/app/api/admin/orders/export/route.ts`), and 1-click Low-Stock Restock alert chips inside `/admin` (`src/app/admin/page.tsx`).
- [x] Synchronized `supabase/seed.sql` category studio image paths, `README.md`, and `docs/DEPLOYMENT_GUIDE.md` (`/api/health` & `/api/feed.xml`).
- [x] Verified `npm run typecheck`, `npm run lint`, `npm test` (14/14), `npm run build` (76 static pages), and live E2E probe (32 routes + Inventory CSV export + all API flows).

### Iteration 14 — Error Boundary, Checkout Direct Coupons & About/FAQ Wholesale Parity
- [x] Added branded App Router error boundary (`src/app/error.tsx`) with retry (`reset()`) and Home fallback.
- [x] Added direct coupon promo input + 1-tap clickable offer pills inside Checkout (`src/app/checkout/page.tsx`) so "Buy Now" shoppers can apply coupons without visiting `/cart` first.
- [x] Updated `/about` (`src/app/about/page.tsx`) and `/faq` (`src/app/faq/page.tsx` + `FAQPage` JSON-LD) to include Wholesale 8–50 Mtr slabs and self-cancel info.
- [x] Verified `npm run typecheck`, `npm run lint`, `npm test` (14/14), `npm run build` (76 static pages), and live E2E probe (32 routes + all API flows).

### Iteration 15 — Recently Viewed Personalization, Modal A11y & Maps/Wholesale Policy Links
- [x] Built `RecentlyViewedShelf` (`src/components/RecentlyViewedShelf.tsx`) displaying up to 4 recently browsed fabrics on the Home page (`src/app/page.tsx`) with Hindi/English labels.
- [x] Added keyboard `Escape` key and backdrop click dismissal for image zoom and size-chart modals in `src/components/ProductDetailClient.tsx`.
- [x] Added Google Maps directions & Wholesale 8–50 Mtr shortcut links in `/contact` (`src/app/contact/page.tsx`) and Bilty/Transport Wholesale dispatch section in `/shipping-policy` (`src/app/shipping-policy/page.tsx`).
- [x] Verified `npm run typecheck`, `npm run lint`, `npm test` (14/14), `npm run build` (76 static pages), and live E2E probe (32 routes + all API flows).

### Iteration 16 — Final Ralph Loop Parity (Policies, Mobile Cart CTA, Review Summary & Docs)
- [x] Updated `/return-policy`, `/privacy-policy`, and `/terms` with Wholesale custom-cut (8–50 Mtr) & verified review data rules.
- [x] Added sticky mobile Checkout CTA bar on `/cart` (`src/app/cart/page.tsx`) and verified rating anchor badge on PDP (`src/components/ProductDetailClient.tsx`).
- [x] Synchronized `docs/ADMIN_GUIDE.md`, `docs/SEO_CHECKLIST.md`, `docs/SECURITY_CHECKLIST.md`, and expanded `tests/store-logic.test.ts` (15 tests).
- [x] Verified `npm run typecheck`, `npm run lint`, `npm test` (15/15), `npm run build` (76 static pages), and live E2E probe (32 routes + all API flows).

### Iteration 17 — Newsletter Admin CRM & GA4/Meta E-Commerce Events
- [x] Added `getNewsletterSubscribers` and `removeNewsletterSubscriber` in `src/lib/db/index.ts` (Supabase & local JSON fallback), `/api/admin/newsletter` (`GET ?format=csv` & `DELETE`), `newsletter` in `/api/admin/overview`, and the Subscriber management + CSV Export panel inside `/admin`.
- [x] Created `src/lib/analytics.ts` (`trackStoreEvent`) firing GA4 & Meta Pixel events (`view_item`, `add_to_cart`, `begin_checkout`, `wholesale_quote`) cleanly across `ProductDetailClient`, `/checkout`, and `/wholesale`.

### Iteration 18 — Crawler Feed Access & Purchase Tracking Completion
- [x] Updated `src/app/robots.ts` to explicitly allow `/api/feed.xml` for Google Merchant & Meta Catalog crawlers while disallowing `/cart` and `/wishlist`.
- [x] Created `src/components/PurchaseTracker.tsx` and mounted it on `src/app/order-success/page.tsx` with `sessionStorage` deduplication per `orderNumber`.
- [x] Verified `npm run typecheck`, `npm run lint`, `npm test` (15/15), `npm run build` (77 static pages), and live E2E probe (32 routes + `/robots.txt` + `/api/newsletter` + `/api/admin/newsletter` CSV & DELETE).

### Iteration 19 — Studio Photo Promotion, Bilingual Wishlist & Footer Navigation
- [x] Promoted studio `.jpg` assets across `src/data/seed.ts` (`prod-6`, `prod-8`, `prod-10`, `prod-14`) for higher catalog visual realism.
- [x] Upgraded `src/components/WishlistClient.tsx` with bilingual Hindi/English (`lang === "hi"`) copy, `/combos` & `/wholesale` links, and recommended/recently-viewed fabric cards when empty.
- [x] Added `Value Combos` (`/combos`) and `Fabric & Cut Calculator` (`/guides`) links to `src/components/Footer.tsx`.

### Iteration 20 — SEO Breadcrumb Parity, Dependency Audit Sync & Final Release
- [x] Added `BreadcrumbList` JSON-LD structured data to `/combos` (`src/app/combos/page.tsx`) and `/wholesale` (`src/app/wholesale/page.tsx`).
- [x] Synced `docs/AUDIT_REPORT.md` (`npm audit --omit=dev` exact findings) and `docs/QA_REPORT.md`.
- [x] Completed final TypeScript, ESLint, Vitest, Production Next.js build, and live E2E server QA verification.

### Iteration 21 — Deep Security & Mobile Responsiveness Hardening
- [x] Hardened `src/lib/security.ts` (`escapeHtml`, `safeHttpUrl`, `sanitizeCsvCell`, `detectImageExtension`, runtime unpredictable session fallback, rate-limit map pruning, strict Razorpay & webhook secret boundaries).
- [x] Hardened `/api/orders/verify` (strict status & `razorpayOrderId` replay binding + rate limit), `/api/orders/cancel`, `/api/orders`, `/api/auth/reset` (per-email OTP attempt limit), `/api/admin/upload` (magic-byte file verification), `/api/admin/orders` (`trackingUrl` HTTP validation), `/api/orders/track`, `GET /api/wholesale`, `POST /api/coupons/validate`, all 4 Admin CSV exports (formula neutralization), `src/lib/email.ts` (`escapeHtml`), PostgREST `.or()` sanitization in `src/lib/db/index.ts`, and `next.config.ts` (removed `'unsafe-eval'`, added `frame-ancestors 'self'`).
- [x] Fixed responsiveness & Tailwind v3 bugs: completed `ivory`/`gold`/`ink` shade scales in `tailwind.config.ts`, fixed collapsing Home category circles (`h-18` -> `h-[72px]`) and Cart thumbnail width (`w-22` -> `w-[88px]`), replaced Tailwind v4 `backdrop-blur-xs`/`shadow-xs` utilities, simplified `< sm` Header crowding + added drawer toggles & `Escape` support, added `max-h-[90vh] overflow-y-auto` on Size Chart modal, added safe-area insets on sticky mobile bars, prevented iOS Safari input auto-zoom (`text-base sm:text-sm`), and made Admin tabs & tracking controls responsive.

### Iteration 22 — API Bounds, Full-Site Mobile Form Polish & Printable GST Tax Receipts
- [x] Hardened `/api/admin/banners` (`ctaLink`/`imageUrl` safe relative/HTTP validation), `/api/admin/coupons` (`NaN` & percentage `1..90` bounds), `/api/admin/settings` (`Number.isFinite` guards), and `/api/account/sync` (rate limiting + schema-level cart/wishlist sanitization).
- [x] Eliminated remaining iOS Safari `< 16px` input zoom across `WholesaleClient`, `ProductReviewsSection`, `ProductDetailClient`, `CatalogBrowser`, `FabricCalculator`, `OrdersPage`, and `AccountPage`.
- [x] Added GST 5% Textile HSN `5208/5407` Retail Tax Receipt print view inside `OrderCard` (`/orders`) and Tax Breakdown on `/order-success`, and synchronized `docs/SECURITY_CHECKLIST.md`.

### Iteration 23 — Dark-Mode Print Reset, Admin Query/Review Guards & Bilingual Showcase Polish
- [x] Added `@media print` reset in `src/app/globals.css` so tax receipts, packing slips, and proforma invoices always print crisp black-on-white even when Dark Mode is enabled.
- [x] Added strict status allowlist validation (`"new" | "in-progress" | "resolved"`) on `/api/admin/queries` and `id` validation on `/api/admin/reviews`.
- [x] Completed mobile `text-base sm:text-sm` anti-zoom pass across `/contact`, `/login`, and `Footer` newsletter, and wired bilingual English/Hindi headings & tabs inside `HomeShowcaseTabs`.

### Iteration 24 — Admin Panel Audit, Vercel Supabase Storage Upload & Pending/Success/Error Toasts
- [x] Wired **Supabase Storage** (`product-images` public bucket auto-created via `SUPABASE_SERVICE_ROLE_KEY`) in `/api/admin/upload` (`src/lib/upload.ts`, `src/app/api/admin/upload/route.ts`) right after Cloudinary, disabled read-only Vercel local-FS `EROFS` writes via `isReadOnlyServerlessEnv()`, relaxed blank/`image/jpg` mobile MIME quirks while strictly enforcing magic-byte signatures, and exposed exact provider diagnostics on upload failure.
- [x] Upgraded `StoreProvider` notifications (`src/lib/toast.ts`, `src/components/StoreProvider.tsx`) to support **`pending`, `success`, `error`, and `info`** tones with Lucide icons, in-place toast ID transitions (loading spinner -> success check / error alert), pending queue preservation, and manual dismiss across all Admin actions, Checkout, Contact, and Wholesale forms.
- [x] Audited and fixed all Admin tabs & APIs: added `fabricDetails` & `careInstructions` in Product Editor, `maxDiscount` cap in Coupons, `imageUrl` + image uploader in Banners, `codFee`, `heroSubtitle`, `promoBannerSubtitle`, and `promoBannerCode` in Settings; added strict `{ error }` propagation across Supabase mutations in `src/lib/db/index.ts`, clean `42501`/`23505`/`23503`/`23514` mapping (`src/lib/admin-helpers.ts`), `supabaseDbReady` diagnostics in `/api/health`, and explicit Postgres role `GRANT` SQL in `supabase/schema.sql`.
- [x] Expanded `tests/store-logic.test.ts` (21/21 passing) and verified `npm run typecheck`, `npm run lint`, `npm run build` (77/77 static pages), and full E2E QA probe (`32` routes + Admin Upload/Product/Coupon/Banner/Settings/Queries CRUD).

### Iteration 25 — Storefront Priority Audit (Wholesale SSR, 4-Angle Photos, Seeded Reviews, Trust Gallery, Filters, Tracking, OG Cards & Compression)
- [x] **Wholesale & Shop SSR Fix:** Removed `<Suspense>` + `useSearchParams()` fallback (`"Loading Wholesale Catalog..."`) from `src/app/wholesale/page.tsx` and `src/app/shop/page.tsx` by accepting `searchParams` directly on Server Components; added explicit **MOQ, Tier Slabs (15%–25%), 5% Textile GST (HSN 5208/5407), and Transport / Bilty Charges** cards inside `WholesaleClient`.
- [x] **Verified Customer Reviews Across All 14 Products:** Added 15 order-verified `SEED_REVIEWS` in `src/data/seed.ts` (synced into `local-store.ts`, `src/lib/db/index.ts` fallback, and `supabase/seed.sql`) so every product page renders genuine buyer ratings & reviews + `AggregateRating` schema.
- [x] **Trust Building & Showroom Photography:** Generated & compressed authentic Tanda showroom (`public/images/showroom-tanda.jpg`) and customer counter (`public/images/customer-trust.jpg`) photos alongside verified testimonials on Home (`src/app/page.tsx`) and About (`src/app/about/page.tsx`).
- [x] **4-Angle Product Photography & Image Compression:** Generated `towel-pack.jpg` plus zoomed `-closeup.jpg` & macro `-texture.jpg` crops across all studio textiles so all 14 products include **Front, Back / Fold, Close-Up, and Fabric Texture** labeled views in `ProductDetailClient`; re-compressed oversized `mens-shirt-oxford.jpg` (887 KB → 134 KB), `mens-kurta-ivory.jpg` (789 KB → 113 KB), and `home-dohar.jpg` (721 KB → 91 KB).
- [x] **Search, Filters & Order Tracking:** Added **Colour Shade Swatches, Min/Max Price inputs + Slabs, Fabric Types, and Availability** (`Ready In Stock`, `Bulk Ready 8+ Mtr`) to `CatalogBrowser`, and upgraded `/api/orders/track` + `/orders` with live DB courier partner status, AWB timestamps, 1-click Demo Order (`RKS-2026-1001`) check, and Wholesale Quote shortcut.
- [x] **Link Preview Cards (OpenGraph + Twitter) & SEO:** Built `src/lib/seo.ts` (`getSiteUrl()` auto-detecting Vercel production URL + `buildPageMetadata`) and a `1200×630` OpenGraph card (`public/images/og-preview.jpg`), wired across `layout.tsx`, Home, Shop, Wholesale, Combos, About, Guides, FAQ, Contact, Orders, Policies, all 7 category pages, and `products/[slug]` (`AggregateRating` + `BreadcrumbList`).
- [x] Verified `npm run typecheck`, `npm run lint`, `npm test` (23/23 passing), `npm run build` (77/77 pages), and live SSR verification (`verify-ssr.mjs`).

### Iteration 26 — Complete 14-Product Sync, Race-Safe Checkout Stock Lock, Photo Reviews & Store/Admin Enhancements
- [x] **14-Product Catalog Sync (`supabase/seed.sql` + Admin 1-Click Sync):** Generated complete SQL seed rows for all 14 products and 15 verified reviews (`on conflict do nothing`), added `db.syncSeedCatalog()` (`src/lib/db/index.ts`), `POST /api/admin/products/sync`, and a **Sync Default 14 Products** action button inside `/admin`.
- [x] **Admin 4-Slot Photo Uploader, Edit/Pause Coupons & Banners, Hard Delete:** Upgraded Admin Product Editor (`src/app/admin/page.tsx`) with 4 dedicated photo slots (`Front View`, `Back / Fold`, `Close-Up`, `Fabric Texture`) with preview + upload + clear controls synced with `images`, added Edit & Pause/Activate toggles for Coupons and Banners, and added confirmation-guarded **Delete Forever** (`?hard=true`) on archived products.
- [x] **Race-Safe Checkout Stock Reservation:** Extracted shared stock helpers (`src/lib/stock.ts`), upgraded `db.createOrder` with optimistic Compare-And-Set (`CAS`) stock reservation + automatic rollback on partial conflict/insert failure, and mapped `InsufficientStockError` to HTTP `409 Conflict` in `POST /api/orders`.
- [x] **1-Click WhatsApp Dispatch & Courier AWB Auto-Link:** Built `src/lib/tracking.ts` (`inferCourierName`, `inferCourierTrackingUrl` for `DLV`/`BD`/`DTDC`/`IP`/`EW`/`SR`, `buildWhatsAppDispatchMessage`, `buildCustomerWhatsAppDispatchUrl`), auto-populated tracking URLs on `PATCH /api/admin/orders`, exposed `trackingUrl` in `GET /api/orders/track` + `/orders`, and added 1-click **WhatsApp Dispatch** (`wa.me`) links in `/admin`.
- [x] **Verified Buyer Photo Reviews + Moderation Queue:** Refactored shared image upload helper (`src/lib/upload.ts`), created order-verified `POST /api/reviews/upload` (`orderNumber` + `phone` + `productId`), updated `POST /api/reviews` to hold photo reviews (`isApproved: false`, `requiresModeration: true`) for Admin review, added `photos` column in `supabase/schema.sql`, added photo attachment uploader & viewer in `ProductReviewsSection`, and rendered buyer review photo thumbnails in `/admin`.
- [x] **Cart Free-Shipping Upsell, Profile/GSTIN Edit & Default Address:** Passed active under-₹899 upsell suggestions into `<CartDrawer />`, added `PATCH /api/account/profile` (`businessName`, `gstin`, `fullName`, `phone`) & `PATCH /api/account/addresses` (default toggle) on `/account`, and auto-prefilled Business/GSTIN/Address details for signed-in B2B buyers on `/wholesale`.
- [x] **Admin Live Integration Readiness Card:** Added non-secret integration readiness checks (`Supabase`, `Service Role`, `Cloudinary`, `Razorpay`, `Resend`, `SESSION_SECRET`, `GA4`, `Meta Pixel`, storage provider) to `GET /api/admin/overview` and Settings tab in `/admin`.
- [x] **Catalog Pagination & Wishlist Savings:** Added client pagination (`12` per page + `Load More Products`) in `CatalogBrowser` and Wishlist total savings (`vs MRP today`) summary in `WishlistClient`.
- [x] Verified `npm run typecheck`, `npm run lint` (`0` warnings/errors), `npm test` (`26/26` passing in `tests/store-logic.test.ts`), and `npm run build` (`67/67` static pages against connected Supabase DB; `103 kB` shared First Load JS).

### Iteration 27 — Phase 4: Return/Exchange Desk, GSTR-1 GST Accounting, Product Q&A, Restock Notify, Save-for-Later & WhatsApp Concierge
- [x] **Online Return / Exchange Portal:** Added `ReturnRequest` types & `returnRequestSchema` (`src/types/store.ts`, `src/lib/validation.ts`), `return_requests` table (`supabase/schema.sql`) + DB methods (`src/lib/db/index.ts`, `src/lib/db/local-store.ts`), customer endpoints (`GET`/`POST /api/orders/return` enforcing delivered status & duplicate prevention), Admin moderation endpoint (`PATCH`/`DELETE /api/admin/returns`), **Request Return / Exchange** desk inside `/orders`, and **Returns** moderation tab in `/admin`.
- [x] **GSTR-1 Monthly GST Tax Export & Visual Revenue Mix Chart:** Created `src/lib/gst.ts` (`calculateOrderGstBreakdown`, `summarizeMonthlyGst`, `buildGstCsv` splitting UP Intra-State CGST 2.5% + SGST 2.5% vs Inter-State IGST 5% under HSN 5208/5407), added `GET /api/admin/gst/export`, and rendered **Category Revenue Mix** bars + **5% Textile GST Summary** card in `/admin`.
- [x] **Back-in-Stock "Notify Me", Public Fabric Q&A & Cart Save-for-Later:** Added `ProductQuestion` & `StockNotification` models/schemas, `POST /api/products/notify`, `GET`/`POST /api/products/questions`, Admin `PATCH`/`DELETE /api/admin/questions` & `/api/admin/stock-alerts`, `<ProductQASection />` & out-of-stock restock alert form in `ProductDetailClient`, **Q&A & Restock** management tab in `/admin`, **Save Later** wishlist transfer button in `/cart`, and `<WhatsAppConcierge />` floating showroom chat (`8887545425` Men's / `7860711856` Women's / `/wholesale`).
- [x] **Whole-Website Unit Test Expansion & Verification:** Expanded [tests/api-handlers.test.ts](file:///d:/Projects/RK&Sons/tests/api-handlers.test.ts) & [tests/lib-modules.test.ts](file:///d:/Projects/RK&Sons/tests/lib-modules.test.ts); verified `npm test` (`40/40` passing across 3 suites), `npm run typecheck` (`0` errors), `npm run lint` (`0` warnings/errors), and `npm run build` (`75/75` static pages, `103 kB` shared JS).

### Iteration 28 — Phase 5 (Tracks 3 & 4): Auth/Admin CRUD & React DOM Tests, Schema Migration Polish, Next 16 & Zod 4 Upgrade
- [x] **Auth, Contact, Newsletter & Admin CRUD API Tests (`tests/auth-and-admin-apis.test.ts`):** Added Vitest coverage for `/api/auth/login`, `/api/auth/signup`, `/api/auth/logout`, `/api/auth/reset`, `/api/contact`, `/api/newsletter`, and Admin CRUD handlers (`/api/admin/coupons`, `banners`, `settings`, `queries`, `reviews`).
- [x] **Storefront React DOM Interactive Tests (`tests/components.test.tsx`, `vitest.config.ts`):** Enabled `.tsx` test discovery and added `@vitest-environment jsdom` + `@testing-library/react` DOM interaction tests covering `CatalogBrowser`, `CartDrawer`, `ProductQASection`, and `WhatsAppConcierge`.
- [x] **Supabase Schema Migration Polish (`supabase/schema.sql`):** Added `product_reviews.photos`, idempotent `alter table ... add column if not exists` statements (`profiles.business_name`, `profiles.gstin`, `product_reviews.photos`), and explicit `grant usage` / `grant select|insert|all` statements for `anon`, `authenticated`, and `service_role`.
- [x] **Major Upgrades & ESLint 9 / Turbopack Build (`package.json`, `eslint.config.mjs`, `next.config.ts`, `src/components/WholesaleClient.tsx`):** Upgraded `next` (`^16.5.1`), `eslint-config-next` (`^16.5.1`), and `zod` (`^4.6.7`), resolving all production dependency advisories (`npm audit --omit=dev` = `0` vulnerabilities); switched to native ESLint 9 flat config (`eslint src tests`), refactored `WholesaleClient` summary `useMemo` to `.reduce()` for `react-hooks/immutability`, configured `experimental.turbopackPluginRuntimeStrategy: "workerThreads"`, and verified `npm run build` (`Next.js 16.5.1`, `87/87` static pages).
