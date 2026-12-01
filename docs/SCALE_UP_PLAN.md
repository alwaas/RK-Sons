# R K & Sons — Future Scale-Up Plan

## Phase 1: Launch (₹0 – ₹999/year)
- Custom `.in` or `.com` domain connected to Vercel Hobby (free)
- Supabase Free Tier (500 MB DB, 50,000 MAUs)
- Cloudinary Free Tier (25 credits/month)
- Razorpay Standard (2% per online transaction, ₹0 monthly fee)
- Manual WhatsApp order follow-ups via `8887545425` & `7860711856`

## Phase 2: Growth (100–500 Orders/Month)
- **Automated Shipping Aggregator:** Integrate **Shiprocket** or **Delhivery** API inside `/api/admin/orders` for 1-click AWB label generation & live SMS/WhatsApp tracking webhooks
- **WhatsApp Business API:** Connect **Interakt**, **AiSensy**, or **Wati** to auto-send order confirmation, shipping updates, and abandoned-cart nudges
- **Rich Media & Reviews:** Enable verified-buyer photo reviews on `/products/[slug]` and upload studio videos/360° fabric closeups on Cloudinary

## Phase 3: Scale (500+ Orders/Month)
- **Infrastructure Upgrade:** Upgrade to Vercel Pro + Supabase Pro (daily automated backups, higher connection pooling, dedicated read replicas)
- **Inventory & POS Sync:** Sync offline Tanda showroom billing/POS stock with online SKU inventory in real time
- **Marketing Automation:** Run Meta Dynamic Product Catalog Ads (using `NEXT_PUBLIC_META_PIXEL_ID`), Google Shopping feed (`/api/feed.xml`), and seasonal festive email/WhatsApp campaigns
- **GST Invoicing:** Auto-generate downloadable GST tax invoice PDFs per order
