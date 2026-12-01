# R K & Sons — SEO Setup Checklist

## Implemented in Code
- [x] Semantic HTML (`<header>`, `<nav>`, `<main>`, `<article>`, `<section>`, `<footer>`)
- [x] Unique page titles & meta descriptions on Home, Shop, all 7 category pages, Product Detail pages, Policies, About, Contact, FAQ
- [x] Keyword-focused clean URLs (`/mens-pants`, `/mens-cotton-shirts`, `/mens-kurta-pajama`, `/unstitched-cotton-suit-material`, `/unstitched-rayon-suit-material`, `/bedsheets`, `/home-furnishings`)
- [x] Dynamic `sitemap.xml` (`/sitemap.xml`) including all categories and active product slugs
- [x] `robots.txt` (`/robots.txt`) blocking `/admin`, `/api/`, `/checkout`, `/account`
- [x] Canonical URLs (`alternates.canonical`) on public pages
- [x] Open Graph & Twitter Card metadata
- [x] JSON-LD Structured Data: `ClothingStore` / `Organization`, `WebSite` (with SearchAction), `Product` + `Offer` on PDPs, `BreadcrumbList` on categories, `FAQPage` on `/faq`
- [x] Descriptive `alt` text on all product & banner images
- [x] Internal cross-category links and `/guides` (with interactive Cloth Cut Calculator), `/combos`, and `/wholesale` pages in `sitemap.xml`
- [x] Google Shopping / Meta Catalog XML Feed (`/api/feed.xml`) and PWA Web App Manifest (`/manifest.webmanifest`)
- [x] Monitoring readiness endpoint (`/api/health`)

## Post-Launch Actions for Store Owner
- [ ] Add `NEXT_PUBLIC_GSC_VERIFICATION` token from [Google Search Console](https://search.google.com/search-console) and submit `https://yourdomain.com/sitemap.xml`
- [ ] Add `NEXT_PUBLIC_GA_MEASUREMENT_ID` (GA4) and `NEXT_PUBLIC_META_PIXEL_ID` in Vercel env vars
- [ ] Create/verify **Google Business Profile** for **R K & Sons, Chintaura Mubarakpur Road, Tanda, Ambedkar Nagar 224190** linking to the live website
- [ ] Publish 2–4 Hindi/English buying guides monthly under `src/app/guides/`
