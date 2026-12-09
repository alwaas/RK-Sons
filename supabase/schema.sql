-- =============================================================================
-- R K & Sons — Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor when moving from local mode to cloud DB
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null default '',
  phone text not null default '',
  business_name text not null default '',
  gstin text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  wishlist jsonb not null default '[]'::jsonb,
  cart jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. Saved Addresses
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null,
  line1 text not null,
  line2 text,
  landmark text,
  city text not null,
  state text not null,
  pincode text not null check (char_length(pincode) = 6),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Categories
create table if not exists public.categories (
  id text primary key,
  name text not null,
  name_hi text not null default '',
  slug text unique not null,
  route text not null,
  department text not null check (department in ('men', 'women', 'home')),
  description text not null default '',
  image_url text not null default '',
  sort_order integer not null default 0
);

-- 4. Products
create table if not exists public.products (
  id text primary key,
  title text not null,
  title_hi text,
  slug text unique not null,
  sku text unique not null,
  category_slug text not null references public.categories(slug) on update cascade,
  category_name text not null,
  department text not null check (department in ('men', 'women', 'home')),
  price integer not null check (price >= 0),
  mrp integer not null check (mrp >= price),
  fabric text not null,
  fabric_details text not null default '',
  care_instructions text not null default '',
  short_description text not null default '',
  description text not null default '',
  images jsonb not null default '[]'::jsonb,
  sizes jsonb not null default '[]'::jsonb,
  size_chart_type text default 'none',
  variants jsonb not null default '[]'::jsonb,
  stock integer not null default 0 check (stock >= 0),
  tags jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_new_arrival boolean not null default false,
  is_best_seller boolean not null default false,
  is_active boolean not null default true,
  delivery_days_min integer not null default 3,
  delivery_days_max integer not null default 6,
  wholesale_moq_meters integer not null default 8,
  wholesale_rate_per_meter integer,
  created_at timestamptz not null default now()
);

-- 5. Coupons
create table if not exists public.coupons (
  id text primary key,
  code text unique not null,
  description text not null default '',
  discount_type text not null check (discount_type in ('percentage', 'flat')),
  discount_value integer not null check (discount_value > 0),
  min_order_amount integer not null default 0,
  max_discount integer,
  is_active boolean not null default true,
  expires_at timestamptz
);

-- 6. Orders
create table if not exists public.orders (
  id text primary key,
  order_number text unique not null,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  shipping_address jsonb not null,
  items jsonb not null,
  subtotal integer not null check (subtotal >= 0),
  shipping_fee integer not null default 0,
  cod_fee integer not null default 0,
  discount_amount integer not null default 0,
  total integer not null check (total >= 0),
  coupon_code text,
  payment_method text not null check (payment_method in ('razorpay', 'cod')),
  payment_status text not null check (payment_status in ('pending', 'paid', 'failed', 'refunded', 'cod_pending')),
  razorpay_order_id text,
  razorpay_payment_id text,
  order_status text not null default 'pending' check (order_status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'refunded')),
  tracking_number text,
  tracking_url text,
  notes text,
  idempotency_key text unique,
  stock_restored boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Store Settings (Single row id = 'default')
create table if not exists public.store_settings (
  id text primary key default 'default',
  brand_name text not null default 'R K & Sons',
  tagline text not null default 'Pure Fabrics & Trusted Ethnic Wear Since Tanda',
  address text not null default 'Chintaura Mubarakpur Road, Tanda, Ambedkar Nagar, U.P.',
  city text not null default 'Tanda',
  state text not null default 'Uttar Pradesh',
  pincode text not null default '224190',
  whatsapp_primary text not null default '918887545425',
  whatsapp_women text not null default '917860711856',
  phone_men text not null default '8887545425',
  phone_women text not null default '7860711856',
  free_shipping_threshold integer not null default 999,
  standard_shipping_fee integer not null default 70,
  cod_enabled boolean not null default true,
  cod_allowed_pincodes jsonb not null default '["224190","224122","224143","224145","224155","224161","224186","224227"]'::jsonb,
  cod_fee integer not null default 0,
  announcement_text text not null default 'Free Pan-India Shipping above ₹999 • COD available in Tanda (224190) • WhatsApp: 8887545425',
  hero_badge text not null default 'Tanda, Ambedkar Nagar • Pan-India Delivery',
  hero_title text not null default 'Timeless Indian Fabrics & Everyday Elegance',
  hero_subtitle text not null default 'Pure cotton & rayon unstitched suits, crisp men''s shirts, kurta-pajama fabrics, trouser cloth & breathable bedsheets straight from R K & Sons.',
  hero_cta_text text not null default 'Explore Collection',
  hero_cta_link text not null default '/shop',
  promo_banner_title text not null default 'Festive & Family Pack Offer — Flat 10% Off',
  promo_banner_subtitle text not null default 'Use code RKS10 on orders above ₹1,499 across Men''s, Women''s & Bedsheets',
  promo_banner_code text not null default 'RKS10',
  promo_banner_active boolean not null default true
);

-- 8. Banners
create table if not exists public.banners (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  cta_text text not null default 'Shop Now',
  cta_link text not null default '/shop',
  image_url text not null default '',
  placement text not null default 'hero',
  is_active boolean not null default true,
  sort_order integer not null default 0
);

-- 9. Contact Queries
create table if not exists public.contact_queries (
  id text primary key,
  name text not null,
  phone text not null,
  email text,
  department text not null default 'men',
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'in-progress', 'resolved')),
  created_at timestamptz not null default now()
);

-- 10. Newsletter Subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  contact text unique not null,
  created_at timestamptz not null default now()
);

-- 11. Verified Product Reviews
create table if not exists public.product_reviews (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  order_number text not null,
  reviewer_name text not null,
  rating integer not null check (rating between 1 and 5),
  title text not null,
  comment text not null,
  photos jsonb not null default '[]'::jsonb,
  is_verified_purchase boolean not null default true,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 12. Wholesale / Bulk Inquiries (Min 8 Mtr MOQ)
create table if not exists public.wholesale_inquiries (
  id text primary key,
  inquiry_number text unique not null,
  business_name text not null,
  contact_name text not null,
  phone text not null,
  email text,
  gstin text,
  city text not null,
  state text not null,
  pincode text not null,
  department text not null default 'all',
  transport_preference text not null default 'Transport / Bilty',
  items jsonb not null default '[]'::jsonb,
  total_meters integer not null default 0,
  estimated_total integer not null default 0,
  quoted_total integer,
  notes text,
  admin_notes text,
  status text not null default 'new' check (status in ('new', 'quoted', 'confirmed', 'dispatched', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast storefront queries
create index if not exists idx_products_category on public.products(category_slug);
create index if not exists idx_products_active on public.products(is_active);
create index if not exists idx_orders_number on public.orders(order_number);
create index if not exists idx_orders_phone on public.orders(customer_phone);
create index if not exists idx_orders_user on public.orders(user_id);

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.store_settings enable row level security;
alter table public.banners enable row level security;
alter table public.contact_queries enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.product_reviews enable row level security;
alter table public.wholesale_inquiries enable row level security;

-- Public read access for storefront catalog & config
create policy "Public read categories" on public.categories for select using (true);
create policy "Public read active products" on public.products for select using (is_active = true);
create policy "Public read settings" on public.store_settings for select using (true);
create policy "Public read active banners" on public.banners for select using (is_active = true);
create policy "Public read approved reviews" on public.product_reviews for select using (is_approved = true);

-- User own profile & addresses & orders
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users manage own addresses" on public.addresses for all using (auth.uid() = user_id);
create policy "Users read own orders" on public.orders for select using (auth.uid() = user_id);

-- Public insert for contact queries & newsletter (validated via Next.js API routes using service role / anon)
create policy "Public submit contact query" on public.contact_queries for insert with check (true);
create policy "Public subscribe newsletter" on public.newsletter_subscribers for insert with check (true);

-- Phase 4 tables: Returns/Exchanges, Product Q&A, Back-in-Stock Notifications
create table if not exists public.return_requests (
  id text primary key,
  request_number text unique not null,
  order_id text not null,
  order_number text not null,
  customer_name text not null,
  customer_phone text not null,
  action text not null check (action in ('return', 'exchange')),
  reason text not null,
  details text not null,
  status text not null default 'requested' check (status in ('requested', 'approved', 'pickup-scheduled', 'completed', 'rejected')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_questions (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  asker_name text not null,
  asker_phone text,
  question text not null,
  answer text,
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  answered_at timestamptz
);

create table if not exists public.stock_notifications (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  product_title text not null,
  color text,
  contact text not null,
  status text not null default 'waiting' check (status in ('waiting', 'notified')),
  created_at timestamptz not null default now()
);

alter table public.return_requests enable row level security;
alter table public.product_questions enable row level security;
alter table public.stock_notifications enable row level security;

create policy "Public read approved product questions" on public.product_questions for select using (is_approved = true);

-- Idempotent column migrations for pre-existing installations
alter table public.profiles add column if not exists business_name text not null default '';
alter table public.profiles add column if not exists gstin text not null default '';
alter table public.product_reviews add column if not exists photos jsonb not null default '[]'::jsonb;

-- Ensure Postgres roles have proper schema & table privileges alongside RLS
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select on public.categories, public.products, public.store_settings, public.banners, public.product_reviews, public.product_questions to anon, authenticated;
grant insert on public.contact_queries, public.newsletter_subscribers to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.addresses to authenticated;
grant select on public.orders to authenticated;

