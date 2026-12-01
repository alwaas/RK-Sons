-- =============================================================================
-- R K & Sons — Supabase Seed Data
-- Run after supabase/schema.sql
-- =============================================================================

insert into public.store_settings (id) values ('default')
on conflict (id) do nothing;

insert into public.categories (id, name, name_hi, slug, route, department, description, image_url, sort_order) values
  ('cat-mens-pants', 'Men''s Pants & Trouser Cloth', 'पैंट व ट्राउज़र कपड़ा', 'mens-pants', '/mens-pants', 'men', 'Tailor-ready formal trouser suiting cloth and stitched cotton-chino pants built for all-day comfort.', '/images/products/mens-pants.jpg', 1),
  ('cat-mens-shirts', 'Men''s Shirts & Shirting', 'मेंस शर्ट व शर्टिंग', 'mens-cotton-shirts', '/mens-cotton-shirts', 'men', 'Breathable pure cotton, linen-blend, and Oxford shirts & unstitched shirting lengths.', '/images/products/mens-shirt-oxford.jpg', 2),
  ('cat-kurta-pajama', 'Men''s Kurta Pajama', 'कुर्ता पजामा व कपड़ा', 'mens-kurta-pajama', '/mens-kurta-pajama', 'men', 'Festive and daily-wear cotton, slub-linen, and Lucknawi kurta-pajama sets and fabric cuts.', '/images/products/mens-kurta-ivory.jpg', 3),
  ('cat-cotton-suits', 'Women''s Unstitched Cotton Suits', 'कॉटन अनस्टिच्ड सूट', 'unstitched-cotton-suit-material', '/unstitched-cotton-suit-material', 'women', '100% pure cambric & mulmul cotton 3-piece unstitched suit materials with full-length dupattas.', '/images/products/cotton-suit-jaipur.jpg', 4),
  ('cat-rayon-suits', 'Women''s Unstitched Rayon Suits', 'रेयॉन अनस्टिच्ड सूट', 'unstitched-rayon-suit-material', '/unstitched-rayon-suit-material', 'women', 'Soft-drape festive & office-wear rayon and modal-blend unstitched dress materials with embroidery.', '/images/products/rayon-suit-teal.svg', 5),
  ('cat-bedsheets', 'Cotton Bedsheets', 'कॉटन बेडशीट', 'bedsheets', '/bedsheets', 'home', 'Skin-friendly, colorfast 144–210 TC pure cotton king and double-bed bedsheets with pillow covers.', '/images/products/bedsheet-royal.svg', 6),
  ('cat-home-furnishings', 'Home Furnishings & More', 'होम फर्निशिंग', 'home-furnishings', '/home-furnishings', 'home', 'Reversible cotton dohars, combed cotton bath towels, cushion covers, and everyday home textiles.', '/images/products/home-dohar.jpg', 7)
on conflict (id) do nothing;

insert into public.coupons (id, code, description, discount_type, discount_value, min_order_amount, max_discount, is_active) values
  ('cpn-1', 'RKS10', 'Flat 10% OFF on orders ₹1,499 and above (Max discount ₹350)', 'percentage', 10, 1499, 350, true),
  ('cpn-2', 'WELCOME100', 'Flat ₹100 OFF on first order above ₹999', 'flat', 100, 999, null, true),
  ('cpn-3', 'TANDA50', 'Flat ₹50 OFF on orders above ₹699', 'flat', 50, 699, null, true)
on conflict (id) do nothing;

insert into public.banners (id, title, subtitle, cta_text, cta_link, image_url, placement, is_active, sort_order) values
  ('ban-1', 'Timeless Indian Fabrics & Everyday Elegance', 'Unstitched Cotton & Rayon Suits, Men''s Wear & Bedsheets — Direct from R K & Sons, Tanda.', 'Shop All Products', '/shop', '/images/hero-banner.jpg', 'hero', true, 1),
  ('ban-2', 'Festive & Family Pack — Save 10% with Code RKS10', 'Free Pan-India delivery above ₹999 • Cash on Delivery in Tanda (224190)', 'Browse Unstitched Suits', '/unstitched-cotton-suit-material', '/images/hero-banner.jpg', 'festival', true, 2)
on conflict (id) do nothing;

