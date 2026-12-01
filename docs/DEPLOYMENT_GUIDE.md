# R K & Sons — Free-Tier Deployment Guide (Vercel + Supabase + Cloudinary + Razorpay)

## 1. Supabase Setup (Free Tier PostgreSQL & Auth)
1. Create a free project at [supabase.com](https://supabase.com) (choose **Mumbai `ap-south-1`** region for fastest Indian latency).
2. Open **SQL Editor** → paste and run `supabase/schema.sql` (12 tables + RLS policies including `product_reviews` and `wholesale_inquiries`).
3. Then run `supabase/seed.sql` to populate categories, coupons, banners, and store settings.
4. Copy `Project URL`, `anon public key`, and `service_role key` from **Project Settings → API**.

## 2. Cloudinary Setup (Free Tier 25 GB Image CDN)
1. Create a free account at [cloudinary.com](https://cloudinary.com).
2. Copy **Cloud Name**, **API Key**, and **API Secret** from the dashboard.
3. Add them to Vercel env vars — the Admin Panel's **Upload** button automatically uses Cloudinary once set.

## 3. Razorpay Setup (Start in Test Mode)
1. Sign up at [razorpay.com](https://razorpay.com) and complete KYC for R K & Sons.
2. In **Test Mode**, generate **Key ID** (`rzp_test_...`) and **Key Secret**.
3. Add `NEXT_PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to Vercel.
4. When ready to accept real UPI/card payments, switch Razorpay dashboard to **Live Mode** and update both keys.

## 4. Resend Email Setup (Free 3,000 emails/month)
1. Create a free account at [resend.com](https://resend.com).
2. Verify your domain (or use Resend's sandbox sender for testing) and set `RESEND_API_KEY` + `EMAIL_FROM`.

## 5. Vercel Deployment (Free Hobby Tier)
1. Push this repository to GitHub (private or public).
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Add all variables from `.env.example` into **Vercel Project Settings → Environment Variables**.
4. Click **Deploy**. Your site gets automatic HTTPS (`*.vercel.app`) and CDN caching.
5. Connect your custom domain (e.g., `rkandsons.in`) in **Project Settings → Domains**.
6. Verify live readiness at `/api/health` (`{"ok":true,"mode":"supabase"}`), XML catalog at `/api/feed.xml`, and submit `/sitemap.xml` in Google Search Console.
