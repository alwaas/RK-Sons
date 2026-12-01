# R K & Sons — Sitemap & Mobile-First Wireframe

**Brand:** R K & Sons
**Address:** Chintaura Mubarakpur Road, Tanda, Ambedkar Nagar, U.P. — 224190
**Men's Department & Primary WhatsApp:** +91 8887545425
**Women's / Girls' Department:** +91 7860711856
**Theme:** Option A — Heritage Ivory (`#FAF7F2`), Royal Maroon (`#6B1D2F`), Muted Gold (`#C59B27`), Warm Ink (`#1F1D1A`) + Optional Dark Mode

---

## 1. SEO-Focused Sitemap (19+ Pages)

| Route | Page | Primary Purpose & Schema |
|---|---|---|
| `/` | Home Page | Hero offer, Category tiles, Featured, New Arrivals, Best Sellers, Promo Banner, Trust Badges, Newsletter, `Organization` + `WebSite` JSON-LD |
| `/shop` | All Products | Search, category/fabric/price/stock filters, sort, pagination |
| `/mens-pants` | Men's Pants & Trouser Cloth | Formal & casual suiting/trouser cloth & ready pants, `BreadcrumbList` |
| `/mens-cotton-shirts` | Men's Shirts & Shirt Cloth | Cotton/linen formal & casual shirts & shirting cloth |
| `/mens-kurta-pajama` | Men's Kurta-Pajama | Festive & daily cotton/linen kurta-pajama sets & fabrics |
| `/unstitched-cotton-suit-material` | Women's Unstitched Cotton Suits | Pure cotton printed/embroidered 3-piece unstitched suits |
| `/unstitched-rayon-suit-material` | Women's Unstitched Rayon Suits | Soft rayon/slub-rayon unstitched suit sets with dupatta |
| `/bedsheets` | Bedsheets | King & double bed pure cotton bedsheets with pillow covers |
| `/home-furnishings` | Other Products & Home Furnishings | Cushion covers, dohars, towels, table runners |
| `/products/[slug]` | Product Detail Page (PDP) | Gallery + zoom, MRP/Price/% off, SKU, Stock, Fabric, Size/Cut & Color variants, Size Chart, PIN Delivery & Tanda COD Check, Related & Recently Viewed, `Product` JSON-LD |
| `/cart` | Shopping Cart | Quantity controls, coupon code, Pan-India shipping rule (Free ≥ ₹999, ₹70 < ₹999), Tanda COD hint |
| `/checkout` | Checkout | Guest & signed-in checkout, Indian states + 6-digit PIN + 10-digit phone validation, Tanda-only COD gate, Razorpay online payment |
| `/order-success` | Order Confirmation | Order ID, receipt summary, instant WhatsApp order share button (`8887545425`) |
| `/orders` | Order Tracking / My Orders | Track by Order ID + Phone or logged-in order history |
| `/login` | Login / Signup / Reset | Customer & Admin sign-in, signup, password reset flow |
| `/account` | Customer Account | Saved addresses, profile, wishlist, order history |
| `/about` | About Us | R K & Sons Tanda heritage, fabric quality promise, store location |
| `/contact` | Contact Us | Men's (`8887545425`) & Women's (`7860711856`) quick call/WhatsApp cards, inquiry form |
| `/shipping-policy` | Shipping & Delivery Policy | Pan-India shipping, Free ≥ ₹999, ₹70 < ₹999, dispatch timelines |
| `/return-policy` | Return, Refund & Exchange Policy | 7-day easy exchange/return rules for unused unwashed items |
| `/privacy-policy` | Privacy Policy | Data handling, Razorpay security, cookies |
| `/terms` | Terms & Conditions | Pricing, Tanda COD terms, jurisdiction |
| `/faq` | FAQ Page | `FAQPage` JSON-LD, Hindi/English friendly answers on fabric length, COD, delivery |
| `/admin` | Admin Dashboard | Role-guarded CRUD for products, variants, categories, orders, tracking, coupons, banners, store settings, CSV export, customer queries |
| `/not-found` | 404 Page | Helpful recovery links & search |

---

## 2. Mobile-First Wireframe (320px–1920px)

### Home Page (Mobile 360px)
```text
+------------------------------------------+
| Free Pan-India Shipping ₹999+ | COD Tanda|  <- Announcement Bar
+------------------------------------------+
| [=]  [RK Logo] R K & Sons   [Q] [♡] [🛒2]|  <- Sticky Header (56px)
+------------------------------------------+
| +--------------------------------------+ |
| | Tanda's Trusted Textile & Clothing   | |
| | Pure Cotton Suits • Kurtas • Shirts  | |
| | [ Shop Collection ]  [ WhatsApp ]    | |
| +--------------------------------------+ |
|                                          |
| Shop by Category (2-col mobile / 4-col)  |
| [Men's Pants] [Men's Shirts]             |
| [Kurta Pajama] [Cotton Suits]            |
| [Rayon Suits]  [Bedsheets]               |
|                                          |
| Featured Products (2-col grid)           |
| +----------------+  +----------------+   |
| | 3:4 Image  [♡] |  | 3:4 Image  [♡] |   |
| | 24% OFF        |  | NEW            |   |
| | Jaipur Cotton  |  | Men's Linen    |   |
| | Unstitched Suit|  | Kurta Pajama   |   |
| | ₹849  ~~₹1120~~|  | ₹1,199 ~~₹1599~~|  |
| | Cotton • Ready |  | Cotton • S-XXL |   |
| +----------------+  +----------------+   |
|                                          |
| New Arrivals | Best Sellers | Combo Sale |
| Trust Strip: Razorpay • Tanda COD •      |
|              7-Day Return • 100% Genuine |
| Store Card (Chintaura Mubarakpur Rd)     |
| Newsletter + Footer + Policy Links       |
+------------------------------------------+
| [Home] [Shop] [Search] [WhatsApp] [Cart] |  <- Sticky Bottom Nav (Mobile)
+------------------------------------------+
```

### Product Detail Page (Mobile 360px)
```text
Home > Women's Cotton Suits > Jaipur Block Print
+------------------------------------------+
|       Swipeable Product Image (Zoom)     |
|       [Thumb 1] [Thumb 2] [Thumb 3]      |
+------------------------------------------+
| Jaipur Floral Unstitched Cotton Suit     |
| SKU: RKS-CS-101 | 100% Pure Cambric      |
| ₹849  ~~₹1,120~~  (24% OFF)  [In Stock]  |
|                                          |
| Color: [Maroon] [Indigo] [Mustard]       |
| Size/Cut: [2.5m Top + 2.5m Bot + 2.25m]  |
| [Size & Fabric Cut Guide]                |
|                                          |
| Check Delivery & Tanda COD:              |
| [ 224190 ] [Check] -> COD Available!     |
|                                          |
| Description | Care | Return Summary      |
| Related & Recently Viewed Products       |
+------------------------------------------+
| [WA Inquiry] [ Add to Cart ] [ Buy Now ] |  <- Sticky PDP Action Bar
+------------------------------------------+
```
