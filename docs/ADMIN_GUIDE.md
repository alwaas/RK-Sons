# R K & Sons — Admin Panel Guide

Access the Admin Panel at **`/admin`** (or click **Admin** in the top navigation bar).

## 1. Signing In
- **Default Local Admin Email:** `admin@rkandsons.in`
- **Default Local Password:** `RkSons@Tanda2026`
*(Change `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local` / Vercel before going live.)*

## 2. Managing Products & Stock
1. Open the **Products & Stock** tab.
2. Fill in **Product Title**, **SKU** (e.g., `RKS-WCS-105`), **Category**, **Sale Price**, **MRP**, **Stock**, **Fabric**, and **Sizes/Cuts**.
3. Upload a real product photo using the **Upload** button (uploads to Cloudinary if configured, or `public/uploads/` locally) or paste an image URL.
4. Toggle **Featured**, **New Arrival**, **Best Seller**, or **Active**.
5. Click **Edit** on any existing product to update prices/photos/stock, or **Archive** to hide out-of-season items without breaking past order history.

## 3. Managing Orders & Tracking
1. Open **Orders & Tracking**.
2. Update an order's **Tracking Number** and **Status** (`pending` → `confirmed` → `shipped` → `delivered` / `cancelled` / `refunded`), then click **Save**.
3. Click **Export Orders CSV** at the top-right to download all orders for Excel/accounting.

## 4. Shipping, Tanda COD & Banners
1. Open **Shipping, COD & Banners**.
2. Adjust **Free Shipping Threshold** (default `999`) and **Standard Shipping Fee** (default `70`).
3. Toggle **Cash on Delivery (COD)** and edit the comma-separated **COD Allowed PIN Codes** (default includes `224190`, `224122`, `224143`, `224145`, `224155`, `224161`, `224186`, `224227`).
4. Update the **Top Announcement Bar**, **Hero Headline**, and **Festive Promo Banner** live without redeploying!

## 5. Coupons & Customer Queries
- **Coupons tab:** Create percentage or flat ₹ discount codes (e.g., `RKS10`, `EID15`) with minimum order thresholds.
- **Customer Queries tab:** View inquiries submitted via `/contact` and mark them `in-progress` or `resolved`.
