# R K & Sons — E-Commerce Storefront & Admin Platform

A mobile-first, SEO-ready, production-grade Indian ethnic & casual clothing and home furnishings e-commerce web application built for **R K & Sons** (Chintaura Mubarakpur Road, Tanda, Ambedkar Nagar, U.P. — 224190).

## Key Store Configuration
- **Brand:** R K & Sons (`#FAF7F2` Heritage Ivory, `#6B1D2F` Royal Maroon, `#C59B27` Gold + Dark Mode)
- **Men's Department & Primary WhatsApp:** `+91 8887545425`
- **Women's / Girls' Department:** `+91 7860711856`
- **Shipping Rules:** Pan-India delivery — **FREE above ₹999**, flat **₹70 below ₹999** (admin-editable)
- **Payments:** Razorpay Online (UPI, Cards, Netbanking, Wallets) + **Cash on Delivery (COD) in Tanda area PIN codes (`224190`, etc.)**
- **Wholesale / Bulk Desk (`/wholesale`):** Tiered wholesale rates starting from **8 Metres minimum MOQ up to 50+ Metres** (15%–25% off) with GSTIN & transport/bilty quote tracking (`RKS-WS-...`)
- **Additional Features:** Order-verified reviews (`/api/reviews`), curated value combos (`/combos`), interactive fabric cut calculator (`/guides`), tailoring cut notes, XML catalog feed (`/api/feed.xml`), PWA manifest (`/manifest.webmanifest`), and health check (`/api/health`)

---

## Tech Stack
- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling:** Tailwind CSS (light + dark mode, mobile-first 320px–1920px)
- **Database & Auth:** Supabase PostgreSQL + Supabase Auth (with automatic local JSON store + signed HMAC cookie fallback when env vars are unset)
- **Payments:** Razorpay (live/test SDK + built-in test-mode simulator fallback)
- **Media:** Next.js Image Optimization + Cloudinary upload ready (`/api/admin/upload`)
- **Email:** Resend transactional order confirmations
- **Testing:** Vitest unit & validation suite

---

## Local Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   *(The app works out-of-the-box without Supabase/Razorpay keys in local preview mode using `data/store.json`.)*
3. **Run development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
4. **Run tests, typecheck & production build:**
   ```bash
   npm run typecheck
   npm test
   npm run lint
   npm run build
   ```

---

## Demo Credentials (Local Mode)
- **Admin Dashboard (`/admin`):** `admin@rkandsons.in` / `RkSons@Tanda2026`
- **Customer Account (`/login`):** `customer@rkandsons.in` / `Customer@123`
- **Sample Order Tracker (`/orders`):** Order `RKS-2026-1001`, Phone `9839012345`

---

## Folder Structure
```text
src/
├── app/                   # App Router pages (Home, Shop, 7 Category SEO routes, PDP, Cart, Checkout, Admin, Policies, API routes)
├── components/            # UI components (Header, Footer, MobileBottomNav, BrandLogo, ProductCard, CatalogBrowser, PDP Client)
├── data/                  # Realistic sample catalog, categories, coupons, banners, demo order
├── lib/
│   ├── db/                # Dual-mode data adapter (Supabase PostgreSQL + local JSON store fallback)
│   ├── constants.ts       # Store info, Indian states, size charts, navigation
│   ├── pricing.ts         # Cart totals, ₹999 free shipping, Tanda COD PIN check, coupons
│   ├── security.ts        # Rate limiter, XSS sanitization, HMAC tokens, Razorpay signature verification
│   ├── validation.ts      # Zod schemas for checkout, contact, auth, products
│   └── email.ts           # Resend transactional email helper
├── types/                 # Shared TypeScript interfaces
supabase/
├── schema.sql             # Production PostgreSQL schema + RLS policies
└── seed.sql               # Initial categories, coupons, banners, settings
docs/                      # Sitemap, Admin Guide, Deployment Guide, SEO, Security, QA Report, Scale-up Plan
```
