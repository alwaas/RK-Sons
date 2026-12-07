import crypto from "node:crypto";
import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from "@/data/seed";
import { hashPassword, sanitizeSlug, verifyPassword } from "@/lib/security";
import {
  applyOrderStockReservation,
  applyStockAdjustment,
  canFulfillStockLine,
  InsufficientStockError,
} from "@/lib/stock";
import type {
  Banner,
  CartItem,
  Category,
  ContactQuery,
  Coupon,
  Order,
  OrderStatus,
  Product,
  ProductQuestion,
  ProductReview,
  ReturnRequest,
  ReturnRequestStatus,
  SavedAddress,
  StockNotification,
  StoreSettings,
  UserProfile,
  WholesaleInquiry,
  WholesaleInquiryStatus,
} from "@/types/store";
import { mutateLocalStore, readLocalStore } from "./local-store";
import {
  getSupabaseAdmin,
  getSupabasePublic,
  isSupabaseConfigured,
} from "./supabase-client";

function safeSecretEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapProductRow(p: any): Product {
  return {
    id: p.id,
    title: p.title,
    titleHi: p.title_hi || undefined,
    slug: p.slug,
    sku: p.sku,
    categorySlug: p.category_slug,
    categoryName: p.category_name,
    department: p.department,
    price: p.price,
    mrp: p.mrp,
    fabric: p.fabric,
    fabricDetails: p.fabric_details || "",
    careInstructions: p.care_instructions || "",
    shortDescription: p.short_description || "",
    description: p.description || "",
    images: p.images || [],
    sizes: p.sizes || [],
    sizeChartType: p.size_chart_type || "none",
    variants: p.variants || [],
    stock: p.stock,
    tags: p.tags || [],
    isFeatured: Boolean(p.is_featured),
    isNewArrival: Boolean(p.is_new_arrival),
    isBestSeller: Boolean(p.is_best_seller),
    isActive: p.is_active !== false,
    deliveryDaysMin: p.delivery_days_min ?? 3,
    deliveryDaysMax: p.delivery_days_max ?? 6,
    wholesaleMoqMeters: p.wholesale_moq_meters ?? 8,
    wholesaleRatePerMeter: p.wholesale_rate_per_meter ?? undefined,
    createdAt: p.created_at,
  };
}

function mapWholesaleRow(w: any): WholesaleInquiry {
  return {
    id: w.id,
    inquiryNumber: w.inquiry_number,
    businessName: w.business_name,
    contactName: w.contact_name,
    phone: w.phone,
    email: w.email || undefined,
    gstin: w.gstin || undefined,
    city: w.city,
    state: w.state,
    pincode: w.pincode,
    department: w.department || "all",
    transportPreference: w.transport_preference || "Transport / Bilty",
    items: w.items || [],
    totalMeters: w.total_meters ?? 0,
    estimatedTotal: w.estimated_total ?? 0,
    quotedTotal: w.quoted_total ?? undefined,
    notes: w.notes || undefined,
    adminNotes: w.admin_notes || undefined,
    status: w.status || "new",
    createdAt: w.created_at,
    updatedAt: w.updated_at,
  };
}

function mapOrderRow(o: any): Order {
  return {
    id: o.id,
    orderNumber: o.order_number,
    userId: o.user_id || undefined,
    customerName: o.customer_name,
    customerPhone: o.customer_phone,
    customerEmail: o.customer_email || undefined,
    shippingAddress: o.shipping_address,
    items: o.items || [],
    subtotal: o.subtotal,
    shippingFee: o.shipping_fee,
    codFee: o.cod_fee,
    discountAmount: o.discount_amount,
    total: o.total,
    couponCode: o.coupon_code || undefined,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    razorpayOrderId: o.razorpay_order_id || undefined,
    razorpayPaymentId: o.razorpay_payment_id || undefined,
    orderStatus: o.order_status,
    trackingNumber: o.tracking_number || undefined,
    trackingUrl: o.tracking_url || undefined,
    notes: o.notes || undefined,
    idempotencyKey: o.idempotency_key || undefined,
    stockRestored: Boolean(o.stock_restored),
    createdAt: o.created_at,
    updatedAt: o.updated_at,
  };
}

function mapSettingsRow(s: any): StoreSettings {
  return {
    brandName: s.brand_name,
    tagline: s.tagline,
    address: s.address,
    city: s.city,
    state: s.state,
    pincode: s.pincode,
    whatsappPrimary: s.whatsapp_primary,
    whatsappWomen: s.whatsapp_women,
    phoneMen: s.phone_men,
    phoneWomen: s.phone_women,
    freeShippingThreshold: s.free_shipping_threshold,
    standardShippingFee: s.standard_shipping_fee,
    codEnabled: Boolean(s.cod_enabled),
    codAllowedPincodes: s.cod_allowed_pincodes || ["224190"],
    codFee: s.cod_fee ?? 0,
    announcementText: s.announcement_text,
    heroBadge: s.hero_badge,
    heroTitle: s.hero_title,
    heroSubtitle: s.hero_subtitle,
    heroCtaText: s.hero_cta_text,
    heroCtaLink: s.hero_cta_link,
    promoBannerTitle: s.promo_banner_title,
    promoBannerSubtitle: s.promo_banner_subtitle,
    promoBannerCode: s.promo_banner_code,
    promoBannerActive: Boolean(s.promo_banner_active),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export const db = {
  async getCategories(): Promise<Category[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("categories")
          .select("*")
          .order("sort_order", { ascending: true });
        if (data && data.length > 0) {
          return data.map((c) => ({
            id: c.id,
            name: c.name,
            nameHi: c.name_hi,
            slug: c.slug,
            route: c.route,
            department: c.department,
            description: c.description,
            imageUrl: c.image_url,
            sortOrder: c.sort_order,
          }));
        }
      }
    }
    return readLocalStore().categories.sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getProducts(options?: {
    includeInactive?: boolean;
    categorySlug?: string;
    search?: string;
    fabric?: string;
    department?: string;
  }): Promise<Product[]> {
    let list = [...readLocalStore().products];

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        let query = sb.from("products").select("*");
        if (!options?.includeInactive) query = query.eq("is_active", true);
        const { data } = await query.order("created_at", { ascending: false });
        if (data && data.length > 0) {
          list = data.map(mapProductRow);
        }
      }
    }

    if (!options?.includeInactive) list = list.filter((p) => p.isActive);
    if (options?.categorySlug)
      list = list.filter((p) => p.categorySlug === options.categorySlug);
    if (options?.department && options.department !== "all")
      list = list.filter((p) => p.department === options.department);
    if (options?.fabric) {
      const f = options.fabric.toLowerCase();
      list = list.filter((p) => p.fabric.toLowerCase().includes(f));
    }
    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.titleHi && p.titleHi.toLowerCase().includes(q)) ||
          p.fabric.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return list;
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("products")
          .select("*")
          .eq("slug", slug)
          .maybeSingle();
        if (data) return mapProductRow(data);
      }
    }
    const products = await this.getProducts({ includeInactive: true });
    return products.find((p) => p.slug === slug) || null;
  },

  async getProductById(id: string): Promise<Product | null> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("products")
          .select("*")
          .eq("id", id)
          .maybeSingle();
        if (data) return mapProductRow(data);
      }
    }
    const products = await this.getProducts({ includeInactive: true });
    return products.find((p) => p.id === id) || null;
  },

  async upsertProduct(
    input: Omit<Product, "id" | "createdAt" | "categoryName" | "department"> & {
      id?: string;
    }
  ): Promise<Product> {
    const cat =
      SEED_CATEGORIES.find((c) => c.slug === input.categorySlug) ||
      SEED_CATEGORIES[0];
    const now = new Date().toISOString();
    const product: Product = {
      ...input,
      id: input.id || `prod-${crypto.randomUUID().slice(0, 8)}`,
      slug: sanitizeSlug(input.slug || input.title),
      categoryName: cat.name,
      department: cat.department,
      deliveryDaysMin: input.deliveryDaysMin || 3,
      deliveryDaysMax: input.deliveryDaysMax || 6,
      createdAt: now,
    };

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("products").upsert({
          id: product.id,
          title: product.title,
          title_hi: product.titleHi || null,
          slug: product.slug,
          sku: product.sku,
          category_slug: product.categorySlug,
          category_name: product.categoryName,
          department: product.department,
          price: product.price,
          mrp: product.mrp,
          fabric: product.fabric,
          fabric_details: product.fabricDetails,
          care_instructions: product.careInstructions,
          short_description: product.shortDescription,
          description: product.description,
          images: product.images,
          sizes: product.sizes,
          size_chart_type: product.sizeChartType || "none",
          variants: product.variants,
          stock: product.stock,
          tags: product.tags,
          is_featured: product.isFeatured,
          is_new_arrival: product.isNewArrival,
          is_best_seller: product.isBestSeller,
          is_active: product.isActive,
          delivery_days_min: product.deliveryDaysMin,
          delivery_days_max: product.deliveryDaysMax,
          wholesale_moq_meters: product.wholesaleMoqMeters ?? 8,
          wholesale_rate_per_meter: product.wholesaleRatePerMeter ?? null,
        });
        if (error) {
          throw new Error(error.message);
        }
        return product;
      }
    }

    return mutateLocalStore((store) => {
      const idx = store.products.findIndex((p) => p.id === product.id);
      if (idx >= 0) {
        product.createdAt = store.products[idx].createdAt;
        store.products[idx] = product;
      } else {
        store.products.unshift(product);
      }
      return product;
    });
  },

  async deleteOrArchiveProduct(id: string, archiveOnly = true): Promise<boolean> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        if (archiveOnly) {
          const { data, error } = await sb
            .from("products")
            .update({ is_active: false })
            .eq("id", id)
            .select("id");
          if (error) throw new Error(error.message);
          return Boolean(data && data.length > 0);
        } else {
          const { data, error } = await sb
            .from("products")
            .delete()
            .eq("id", id)
            .select("id");
          if (error) throw new Error(error.message);
          return Boolean(data && data.length > 0);
        }
      }
    }
    return mutateLocalStore((store) => {
      const idx = store.products.findIndex((p) => p.id === id);
      if (idx < 0) return false;
      if (archiveOnly) store.products[idx].isActive = false;
      else store.products.splice(idx, 1);
      return true;
    });
  },

  async getSettings(): Promise<StoreSettings> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("store_settings")
          .select("*")
          .eq("id", "default")
          .maybeSingle();
        if (data) return mapSettingsRow(data);
      }
    }
    return readLocalStore().settings;
  },

  async updateSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
    const cleanPatch = Object.fromEntries(
      Object.entries(patch).filter(([, v]) => v !== undefined)
    ) as Partial<StoreSettings>;

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const current = await this.getSettings();
        const merged = { ...current, ...cleanPatch };
        const { error } = await sb.from("store_settings").upsert({
          id: "default",
          brand_name: merged.brandName,
          tagline: merged.tagline,
          address: merged.address,
          city: merged.city,
          state: merged.state,
          pincode: merged.pincode,
          whatsapp_primary: merged.whatsappPrimary,
          whatsapp_women: merged.whatsappWomen,
          phone_men: merged.phoneMen,
          phone_women: merged.phoneWomen,
          free_shipping_threshold: merged.freeShippingThreshold,
          standard_shipping_fee: merged.standardShippingFee,
          cod_enabled: merged.codEnabled,
          cod_allowed_pincodes: merged.codAllowedPincodes,
          cod_fee: merged.codFee,
          announcement_text: merged.announcementText,
          hero_badge: merged.heroBadge,
          hero_title: merged.heroTitle,
          hero_subtitle: merged.heroSubtitle,
          hero_cta_text: merged.heroCtaText,
          hero_cta_link: merged.heroCtaLink,
          promo_banner_title: merged.promoBannerTitle,
          promo_banner_subtitle: merged.promoBannerSubtitle,
          promo_banner_code: merged.promoBannerCode,
          promo_banner_active: merged.promoBannerActive,
        });
        if (error) throw new Error(error.message);
        return merged;
      }
    }

    return mutateLocalStore((store) => {
      store.settings = { ...store.settings, ...cleanPatch };
      return store.settings;
    });
  },

  async getCoupons(): Promise<Coupon[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb.from("coupons").select("*");
        if (data) {
          return data.map((c) => ({
            id: c.id,
            code: c.code,
            description: c.description,
            discountType: c.discount_type,
            discountValue: c.discount_value,
            minOrderAmount: c.min_order_amount,
            maxDiscount: c.max_discount ?? undefined,
            isActive: Boolean(c.is_active),
            expiresAt: c.expires_at || undefined,
          }));
        }
      }
    }
    return readLocalStore().coupons;
  },

  async getCouponByCode(code: string): Promise<Coupon | null> {
    const clean = code.trim().toUpperCase();
    const all = await this.getCoupons();
    return all.find((c) => c.code.toUpperCase() === clean) || null;
  },

  async upsertCoupon(coupon: Coupon): Promise<Coupon> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("coupons").upsert({
          id: coupon.id,
          code: coupon.code,
          description: coupon.description,
          discount_type: coupon.discountType,
          discount_value: coupon.discountValue,
          min_order_amount: coupon.minOrderAmount,
          max_discount: coupon.maxDiscount ?? null,
          is_active: coupon.isActive,
          expires_at: coupon.expiresAt || null,
        });
        if (error) throw new Error(error.message);
        return coupon;
      }
    }
    return mutateLocalStore((store) => {
      const idx = store.coupons.findIndex((c) => c.id === coupon.id);
      if (idx >= 0) store.coupons[idx] = coupon;
      else store.coupons.unshift(coupon);
      return coupon;
    });
  },

  async deleteCoupon(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("coupons").delete().eq("id", id);
        if (error) throw new Error(error.message);
        return;
      }
    }
    mutateLocalStore((store) => {
      store.coupons = store.coupons.filter((c) => c.id !== id);
    });
  },

  async getBanners(): Promise<Banner[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("banners")
          .select("*")
          .order("sort_order", { ascending: true });
        if (data) {
          return data.map((b) => ({
            id: b.id,
            title: b.title,
            subtitle: b.subtitle,
            ctaText: b.cta_text,
            ctaLink: b.cta_link,
            imageUrl: b.image_url,
            placement: b.placement,
            isActive: Boolean(b.is_active),
            sortOrder: b.sort_order,
          }));
        }
      }
    }
    return readLocalStore().banners.sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async upsertBanner(banner: Banner): Promise<Banner> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("banners").upsert({
          id: banner.id,
          title: banner.title,
          subtitle: banner.subtitle,
          cta_text: banner.ctaText,
          cta_link: banner.ctaLink,
          image_url: banner.imageUrl,
          placement: banner.placement,
          is_active: banner.isActive,
          sort_order: banner.sortOrder,
        });
        if (error) throw new Error(error.message);
        return banner;
      }
    }
    return mutateLocalStore((store) => {
      const idx = store.banners.findIndex((b) => b.id === banner.id);
      if (idx >= 0) store.banners[idx] = banner;
      else store.banners.push(banner);
      return banner;
    });
  },

  async deleteBanner(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("banners").delete().eq("id", id);
        if (error) throw new Error(error.message);
        return;
      }
    }
    mutateLocalStore((store) => {
      store.banners = store.banners.filter((b) => b.id !== id);
    });
  },

  async getOrders(): Promise<Order[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false });
        if (data) return data.map(mapOrderRow);
      }
    }
    return readLocalStore().orders.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async getOrderByNumber(orderNumber: string): Promise<Order | null> {
    const clean = orderNumber.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    const safeRaw = orderNumber.trim().replace(/[^a-zA-Z0-9_-]/g, "");
    if (!clean) return null;
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("orders")
          .select("*")
          .or(`order_number.ilike.${clean},id.eq.${safeRaw}`)
          .maybeSingle();
        if (data) return mapOrderRow(data);
      }
    }
    return (
      readLocalStore().orders.find(
        (o) => o.orderNumber.toUpperCase() === clean || o.id === safeRaw
      ) || null
    );
  },

  async getOrderByIdempotencyKey(key: string): Promise<Order | null> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("orders")
          .select("*")
          .eq("idempotency_key", key)
          .maybeSingle();
        if (data) return mapOrderRow(data);
      }
    }
    return (
      readLocalStore().orders.find((o) => o.idempotencyKey === key) || null
    );
  },

  async getOrderByRazorpayOrderId(razorpayOrderId: string): Promise<Order | null> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("orders")
          .select("*")
          .eq("razorpay_order_id", razorpayOrderId)
          .maybeSingle();
        if (data) return mapOrderRow(data);
      }
    }
    return (
      readLocalStore().orders.find(
        (o) => o.razorpayOrderId === razorpayOrderId
      ) || null
    );
  },

  async getOrdersForUser(userId: string): Promise<Order[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("orders")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });
        if (data) return data.map(mapOrderRow);
      }
    }
    return readLocalStore()
      .orders.filter((o) => o.userId === userId)
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  async createOrder(order: Order): Promise<Order> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const reserved: { productId: string; color: string; quantity: number }[] = [];

        const rollbackReserved = async () => {
          for (const r of reserved.reverse()) {
            for (let attempt = 0; attempt < 3; attempt++) {
              const latest = await this.getProductById(r.productId);
              if (!latest) break;
              const restored = applyStockAdjustment(latest, r.color, r.quantity);
              const { data: casOk } = await sb
                .from("products")
                .update({ stock: restored.stock, variants: restored.variants })
                .eq("id", latest.id)
                .eq("stock", latest.stock)
                .select("id");
              if (casOk && casOk.length > 0) break;
            }
          }
        };

        // Reserve stock BEFORE creating the order using optimistic Compare-And-Set retries
        for (const item of order.items) {
          let itemReserved = false;
          for (let attempt = 0; attempt < 3; attempt++) {
            const prod = await this.getProductById(item.productId);
            if (!prod) {
              await rollbackReserved();
              throw new InsufficientStockError(`"${item.title}" is no longer available.`);
            }
            const check = canFulfillStockLine(prod, item.color, item.quantity);
            if (!check.ok) {
              await rollbackReserved();
              throw new InsufficientStockError(check.reason);
            }
            const adj = applyStockAdjustment(prod, item.color, -item.quantity);
            const { data: casData, error: casErr } = await sb
              .from("products")
              .update({ stock: adj.stock, variants: adj.variants })
              .eq("id", prod.id)
              .eq("stock", prod.stock)
              .select("id");
            if (casErr) {
              await rollbackReserved();
              throw new Error(casErr.message);
            }
            if (casData && casData.length > 0) {
              reserved.push({
                productId: item.productId,
                color: item.color,
                quantity: item.quantity,
              });
              itemReserved = true;
              break;
            }
          }
          if (!itemReserved) {
            await rollbackReserved();
            throw new InsufficientStockError(
              `Stock changed while checking out "${item.title}". Please refresh bag and retry.`
            );
          }
        }

        const { error: orderErr } = await sb.from("orders").insert({
          id: order.id,
          order_number: order.orderNumber,
          user_id: order.userId || null,
          customer_name: order.customerName,
          customer_phone: order.customerPhone,
          customer_email: order.customerEmail || null,
          shipping_address: order.shippingAddress,
          items: order.items,
          subtotal: order.subtotal,
          shipping_fee: order.shippingFee,
          cod_fee: order.codFee,
          discount_amount: order.discountAmount,
          total: order.total,
          coupon_code: order.couponCode || null,
          payment_method: order.paymentMethod,
          payment_status: order.paymentStatus,
          razorpay_order_id: order.razorpayOrderId || null,
          order_status: order.orderStatus,
          notes: order.notes || null,
          idempotency_key: order.idempotencyKey || null,
          stock_restored: false,
        });
        if (orderErr) {
          await rollbackReserved();
          throw new Error(orderErr.message);
        }
        return order;
      }
    }

    return mutateLocalStore((store) => {
      store.products = applyOrderStockReservation(store.products, order.items);
      store.orders.unshift(order);
      return order;
    });
  },

  async updateOrderStatus(
    orderId: string,
    patch: {
      orderStatus?: OrderStatus;
      paymentStatus?: Order["paymentStatus"];
      trackingNumber?: string;
      trackingUrl?: string;
      razorpayPaymentId?: string;
    }
  ): Promise<Order | null> {
    const shouldRestoreStock = (
      nextOrderStatus?: OrderStatus,
      nextPaymentStatus?: Order["paymentStatus"],
      alreadyRestored?: boolean
    ) =>
      !alreadyRestored &&
      (nextOrderStatus === "cancelled" ||
        nextOrderStatus === "refunded" ||
        nextPaymentStatus === "failed");

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const existing = await this.getOrderByNumber(orderId);
        if (!existing) return null;

        const restore = shouldRestoreStock(
          patch.orderStatus,
          patch.paymentStatus,
          existing.stockRestored
        );

        const updatePayload: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        };
        if (patch.orderStatus) updatePayload.order_status = patch.orderStatus;
        if (patch.paymentStatus) updatePayload.payment_status = patch.paymentStatus;
        if (patch.trackingNumber !== undefined)
          updatePayload.tracking_number = patch.trackingNumber;
        if (patch.trackingUrl !== undefined)
          updatePayload.tracking_url = patch.trackingUrl;
        if (patch.razorpayPaymentId !== undefined)
          updatePayload.razorpay_payment_id = patch.razorpayPaymentId;
        if (restore) updatePayload.stock_restored = true;

        const { data, error } = await sb
          .from("orders")
          .update(updatePayload)
          .eq("id", existing.id)
          .select("*")
          .maybeSingle();
        if (error) throw new Error(error.message);

        if (restore) {
          for (const item of existing.items) {
            const prod = await this.getProductById(item.productId);
            if (prod) {
              const adj = applyStockAdjustment(prod, item.color, item.quantity);
              const { error: stockErr } = await sb
                .from("products")
                .update({ stock: adj.stock, variants: adj.variants })
                .eq("id", prod.id);
              if (stockErr) throw new Error(stockErr.message);
            }
          }
        }
        return data ? mapOrderRow(data) : null;
      }
    }

    return mutateLocalStore((store) => {
      const order = store.orders.find(
        (o) => o.id === orderId || o.orderNumber === orderId
      );
      if (!order) return null;

      const restore = shouldRestoreStock(
        patch.orderStatus,
        patch.paymentStatus,
        order.stockRestored
      );

      if (patch.orderStatus) order.orderStatus = patch.orderStatus;
      if (patch.paymentStatus) order.paymentStatus = patch.paymentStatus;
      if (patch.trackingNumber !== undefined)
        order.trackingNumber = patch.trackingNumber;
      if (patch.trackingUrl !== undefined) order.trackingUrl = patch.trackingUrl;
      if (patch.razorpayPaymentId !== undefined)
        order.razorpayPaymentId = patch.razorpayPaymentId;

      if (restore) {
        for (const item of order.items) {
          const idx = store.products.findIndex((p) => p.id === item.productId);
          if (idx >= 0) {
            store.products[idx] = applyStockAdjustment(
              store.products[idx],
              item.color,
              item.quantity
            );
          }
        }
        order.stockRestored = true;
      }

      order.updatedAt = new Date().toISOString();
      return order;
    });
  },

  async getQueries(): Promise<ContactQuery[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("contact_queries")
          .select("*")
          .order("created_at", { ascending: false });
        if (data) {
          return data.map((q) => ({
            id: q.id,
            name: q.name,
            phone: q.phone,
            email: q.email || undefined,
            department: q.department,
            subject: q.subject,
            message: q.message,
            status: q.status,
            createdAt: q.created_at,
          }));
        }
      }
    }
    return readLocalStore().queries.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async addQuery(
    input: Omit<ContactQuery, "id" | "status" | "createdAt">
  ): Promise<ContactQuery> {
    const query: ContactQuery = {
      ...input,
      id: `qry-${crypto.randomUUID().slice(0, 8)}`,
      status: "new",
      createdAt: new Date().toISOString(),
    };
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        await sb.from("contact_queries").insert({
          id: query.id,
          name: query.name,
          phone: query.phone,
          email: query.email || null,
          department: query.department,
          subject: query.subject,
          message: query.message,
          status: query.status,
        });
        return query;
      }
    }
    return mutateLocalStore((store) => {
      store.queries.unshift(query);
      return query;
    });
  },

  async updateQueryStatus(
    id: string,
    status: ContactQuery["status"]
  ): Promise<ContactQuery | null> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data, error } = await sb
          .from("contact_queries")
          .update({ status })
          .eq("id", id)
          .select("*")
          .maybeSingle();
        if (error) throw new Error(error.message);
        if (data) {
          return {
            id: data.id,
            name: data.name,
            phone: data.phone,
            email: data.email || undefined,
            department: data.department,
            subject: data.subject,
            message: data.message,
            status: data.status,
            createdAt: data.created_at,
          };
        }
        return null;
      }
    }
    return mutateLocalStore((store) => {
      const q = store.queries.find((item) => item.id === id);
      if (!q) return null;
      q.status = status;
      return q;
    });
  },

  async addNewsletterSubscriber(contact: string): Promise<boolean> {
    const clean = contact.trim().toLowerCase();
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        await sb
          .from("newsletter_subscribers")
          .upsert({ contact: clean }, { onConflict: "contact" });
        return true;
      }
    }
    return mutateLocalStore((store) => {
      if (!store.newsletter.includes(clean)) {
        store.newsletter.push(clean);
      }
      return true;
    });
  },

  async getNewsletterSubscribers(): Promise<string[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("newsletter_subscribers")
          .select("contact")
          .order("created_at", { ascending: false });
        if (data) return data.map((r) => String(r.contact));
      }
    }
    return [...(readLocalStore().newsletter || [])].reverse();
  },

  async removeNewsletterSubscriber(contact: string): Promise<void> {
    const clean = contact.trim().toLowerCase();
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb
          .from("newsletter_subscribers")
          .delete()
          .eq("contact", clean);
        if (error) throw new Error(error.message);
        return;
      }
    }
    mutateLocalStore((store) => {
      store.newsletter = (store.newsletter || []).filter(
        (c) => c.toLowerCase() !== clean
      );
    });
  },

  async userExistsByEmail(email: string): Promise<boolean> {
    const cleanEmail = email.trim().toLowerCase();
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("profiles")
          .select("id")
          .eq("email", cleanEmail)
          .maybeSingle();
        if (data) return true;
      }
    }
    return readLocalStore().users.some(
      (u) => u.email.toLowerCase() === cleanEmail
    );
  },

  async authenticateUser(
    email: string,
    password: string
  ): Promise<UserProfile | null> {
    const cleanEmail = email.trim().toLowerCase();
    const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envAdminPass = process.env.ADMIN_PASSWORD;
    const matchesEnvAdmin = Boolean(
      envAdminEmail &&
        envAdminPass &&
        cleanEmail === envAdminEmail &&
        safeSecretEquals(password, envAdminPass)
    );

    if (isSupabaseConfigured()) {
      const authSb = getSupabasePublic() || getSupabaseAdmin();
      const adminSb = getSupabaseAdmin();
      if (authSb) {
        try {
          const { data: authData, error } = await authSb.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (!error && authData.user) {
            const dbClient = adminSb || authSb;
            const { data: profile } = await dbClient
              .from("profiles")
              .select("*")
              .eq("id", authData.user.id)
              .maybeSingle();

            const effectiveRole: "admin" | "customer" =
              matchesEnvAdmin || profile?.role === "admin" ? "admin" : "customer";

            if (adminSb && (!profile || (matchesEnvAdmin && profile.role !== "admin"))) {
              await adminSb.from("profiles").upsert({
                id: authData.user.id,
                email: cleanEmail,
                full_name:
                  profile?.full_name ||
                  (authData.user.user_metadata?.full_name as string) ||
                  (effectiveRole === "admin" ? "R K & Sons Admin" : "Customer"),
                phone:
                  profile?.phone ||
                  (authData.user.user_metadata?.phone as string) ||
                  "",
                role: effectiveRole,
                wishlist: profile?.wishlist || [],
                cart: profile?.cart || [],
              });
            }

            return {
              id: authData.user.id,
              email: cleanEmail,
              fullName:
                profile?.full_name ||
                (authData.user.user_metadata?.full_name as string) ||
                (effectiveRole === "admin" ? "R K & Sons Admin" : "Customer"),
              phone:
                profile?.phone ||
                (authData.user.user_metadata?.phone as string) ||
                "",
              businessName: profile?.business_name || undefined,
              gstin: profile?.gstin || undefined,
              role: effectiveRole,
              addresses: [],
              wishlist: profile?.wishlist || [],
              cart: profile?.cart || [],
              createdAt: authData.user.created_at,
            };
          }
          if (error) {
            console.warn("[R K & Sons Auth] Supabase signIn failed:", error.message);
          }
        } catch (err) {
          console.warn("[R K & Sons Auth] Supabase signIn exception:", err);
        }

        // If credentials match server-configured ADMIN_EMAIL + ADMIN_PASSWORD, auto-sync/authenticate admin
        if (matchesEnvAdmin) {
          let adminId = "admin-env";
          if (adminSb && process.env.SUPABASE_SERVICE_ROLE_KEY) {
            try {
              const { data: existingProfile } = await adminSb
                .from("profiles")
                .select("id")
                .eq("email", cleanEmail)
                .maybeSingle();

              if (existingProfile?.id) {
                adminId = existingProfile.id;
                await adminSb.auth.admin.updateUserById(adminId, {
                  password,
                  email_confirm: true,
                });
                await adminSb
                  .from("profiles")
                  .update({ role: "admin" })
                  .eq("id", adminId);
              } else {
                const { data: created } = await adminSb.auth.admin.createUser({
                  email: cleanEmail,
                  password,
                  email_confirm: true,
                  user_metadata: {
                    full_name: "R K & Sons Admin",
                    role: "admin",
                  },
                });
                if (created?.user?.id) {
                  adminId = created.user.id;
                  await adminSb.from("profiles").upsert({
                    id: adminId,
                    email: cleanEmail,
                    full_name: "R K & Sons Admin",
                    phone: "8887545425",
                    role: "admin",
                    wishlist: [],
                    cart: [],
                  });
                } else {
                  const { data: usersList } = await adminSb.auth.admin.listUsers({
                    page: 1,
                    perPage: 100,
                  });
                  const existingAuthUser = usersList?.users?.find(
                    (u) => u.email?.toLowerCase() === cleanEmail
                  );
                  if (existingAuthUser?.id) {
                    adminId = existingAuthUser.id;
                    await adminSb.auth.admin.updateUserById(adminId, {
                      password,
                      email_confirm: true,
                    });
                    await adminSb.from("profiles").upsert({
                      id: adminId,
                      email: cleanEmail,
                      full_name: "R K & Sons Admin",
                      phone: "8887545425",
                      role: "admin",
                      wishlist: [],
                      cart: [],
                    });
                  }
                }
              }
            } catch (syncErr) {
              console.warn("[R K & Sons Auth] Admin Supabase sync fallback:", syncErr);
            }
          }

          return {
            id: adminId,
            email: cleanEmail,
            fullName: "R K & Sons Admin",
            phone: "8887545425",
            role: "admin",
            addresses: [],
            wishlist: [],
            cart: [],
            createdAt: new Date().toISOString(),
          };
        }

        return null;
      }
    }

    const user = readLocalStore().users.find(
      (u) => u.email.toLowerCase() === cleanEmail
    );
    if (!user || !user.passwordHash) return null;
    const valid = await verifyPassword(password, user.passwordHash);
    return valid ? user : null;
  },

  async createUser(input: {
    email: string;
    fullName: string;
    phone: string;
    password: string;
  }): Promise<{ user?: UserProfile; error?: string }> {
    const cleanEmail = input.email.trim().toLowerCase();

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data: created, error } = await sb.auth.admin.createUser({
          email: cleanEmail,
          password: input.password,
          email_confirm: true,
          user_metadata: { full_name: input.fullName, phone: input.phone },
        });
        if (error || !created.user) {
          return { error: error?.message || "Unable to register account." };
        }
        await sb.from("profiles").upsert({
          id: created.user.id,
          email: cleanEmail,
          full_name: input.fullName,
          phone: input.phone,
          role: "customer",
          wishlist: [],
          cart: [],
        });
        return {
          user: {
            id: created.user.id,
            email: cleanEmail,
            fullName: input.fullName,
            phone: input.phone,
            role: "customer",
            addresses: [],
            wishlist: [],
            cart: [],
            createdAt: created.user.created_at,
          },
        };
      }
    }

    const exists = readLocalStore().users.some(
      (u) => u.email.toLowerCase() === cleanEmail
    );
    if (exists) {
      return { error: "An account with this email already exists." };
    }
    const passwordHash = await hashPassword(input.password);
    const user: UserProfile = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      email: cleanEmail,
      fullName: input.fullName,
      phone: input.phone,
      role: "customer",
      passwordHash,
      addresses: [],
      wishlist: [],
      cart: [],
      createdAt: new Date().toISOString(),
    };
    mutateLocalStore((store) => {
      store.users.push(user);
    });
    return { user };
  },

  async getUserById(userId: string): Promise<UserProfile | null> {
    if (userId === "admin-env" && process.env.ADMIN_EMAIL) {
      return {
        id: "admin-env",
        email: process.env.ADMIN_EMAIL.trim().toLowerCase(),
        fullName: "R K & Sons Admin",
        phone: "8887545425",
        role: "admin",
        addresses: [],
        wishlist: [],
        cart: [],
        createdAt: new Date().toISOString(),
      };
    }
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const [{ data: profile }, { data: addresses }] = await Promise.all([
          sb.from("profiles").select("*").eq("id", userId).maybeSingle(),
          sb.from("addresses").select("*").eq("user_id", userId),
        ]);
        if (!profile) return null;
        return {
          id: profile.id,
          email: profile.email,
          fullName: profile.full_name,
          phone: profile.phone,
          businessName: profile.business_name || undefined,
          gstin: profile.gstin || undefined,
          role: profile.role,
          addresses: (addresses || []).map((a) => ({
            id: a.id,
            label: a.label,
            fullName: a.full_name,
            phone: a.phone,
            line1: a.line1,
            line2: a.line2 || undefined,
            landmark: a.landmark || undefined,
            city: a.city,
            state: a.state,
            pincode: a.pincode,
            isDefault: Boolean(a.is_default),
          })),
          wishlist: profile.wishlist || [],
          cart: profile.cart || [],
          createdAt: profile.created_at,
        };
      }
    }
    return readLocalStore().users.find((u) => u.id === userId) || null;
  },

  async updateUserProfile(
    userId: string,
    patch: {
      fullName: string;
      phone: string;
      businessName?: string;
      gstin?: string;
    }
  ): Promise<UserProfile | null> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const updatePayload: Record<string, unknown> = {
          full_name: patch.fullName,
          phone: patch.phone,
          business_name: patch.businessName || "",
          gstin: patch.gstin || "",
        };
        let { error } = await sb
          .from("profiles")
          .update(updatePayload)
          .eq("id", userId);

        // Fallback if optional business_name/gstin columns have not been migrated yet
        if (error && /column|business_name|gstin/i.test(error.message)) {
          const fallbackRes = await sb
            .from("profiles")
            .update({ full_name: patch.fullName, phone: patch.phone })
            .eq("id", userId);
          error = fallbackRes.error;
        }
        if (error) throw new Error(error.message);
        return this.getUserById(userId);
      }
    }

    return mutateLocalStore((store) => {
      const user = store.users.find((u) => u.id === userId);
      if (!user) return null;
      user.fullName = patch.fullName;
      user.phone = patch.phone;
      user.businessName = patch.businessName || undefined;
      user.gstin = patch.gstin || undefined;
      return user;
    });
  },

  async setDefaultUserAddress(
    userId: string,
    addressId: string
  ): Promise<boolean> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error: resetErr } = await sb
          .from("addresses")
          .update({ is_default: false })
          .eq("user_id", userId);
        if (resetErr) throw new Error(resetErr.message);
        const { data, error: setErr } = await sb
          .from("addresses")
          .update({ is_default: true })
          .eq("id", addressId)
          .eq("user_id", userId)
          .select("id");
        if (setErr) throw new Error(setErr.message);
        return Boolean(data && data.length > 0);
      }
    }
    return mutateLocalStore((store) => {
      const user = store.users.find((u) => u.id === userId);
      if (!user) return false;
      let found = false;
      user.addresses.forEach((a) => {
        if (a.id === addressId) {
          a.isDefault = true;
          found = true;
        } else {
          a.isDefault = false;
        }
      });
      return found;
    });
  },

  async resetUserPassword(email: string, newPassword: string): Promise<boolean> {
    const cleanEmail = email.trim().toLowerCase();
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data: profile } = await sb
          .from("profiles")
          .select("id")
          .eq("email", cleanEmail)
          .maybeSingle();
        if (!profile) return false;
        const { error } = await sb.auth.admin.updateUserById(profile.id, {
          password: newPassword,
        });
        return !error;
      }
    }

    const hash = await hashPassword(newPassword);
    return mutateLocalStore((store) => {
      const user = store.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!user) return false;
      user.passwordHash = hash;
      return true;
    });
  },

  async addUserAddress(
    userId: string,
    address: Omit<SavedAddress, "id">
  ): Promise<SavedAddress | null> {
    const saved: SavedAddress = {
      ...address,
      id: `addr-${crypto.randomUUID().slice(0, 8)}`,
    };
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        if (saved.isDefault) {
          await sb
            .from("addresses")
            .update({ is_default: false })
            .eq("user_id", userId);
        }
        await sb.from("addresses").insert({
          id: crypto.randomUUID(),
          user_id: userId,
          label: saved.label,
          full_name: saved.fullName,
          phone: saved.phone,
          line1: saved.line1,
          line2: saved.line2 || null,
          landmark: saved.landmark || null,
          city: saved.city,
          state: saved.state,
          pincode: saved.pincode,
          is_default: saved.isDefault,
        });
        return saved;
      }
    }
    return mutateLocalStore((store) => {
      const user = store.users.find((u) => u.id === userId);
      if (!user) return null;
      if (saved.isDefault) {
        user.addresses.forEach((a) => (a.isDefault = false));
      }
      user.addresses.push(saved);
      return saved;
    });
  },

  async deleteUserAddress(userId: string, addressId: string): Promise<boolean> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        await sb
          .from("addresses")
          .delete()
          .eq("id", addressId)
          .eq("user_id", userId);
        return true;
      }
    }
    return mutateLocalStore((store) => {
      const user = store.users.find((u) => u.id === userId);
      if (!user) return false;
      const before = user.addresses.length;
      user.addresses = user.addresses.filter((a) => a.id !== addressId);
      return user.addresses.length !== before;
    });
  },

  async syncUserCartAndWishlist(
    userId: string,
    patch: { cart?: CartItem[]; wishlist?: string[] }
  ): Promise<{ cart: CartItem[]; wishlist: string[] } | null> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const update: Record<string, unknown> = {};
        if (patch.cart !== undefined) update.cart = patch.cart;
        if (patch.wishlist !== undefined) update.wishlist = patch.wishlist;
        if (Object.keys(update).length > 0) {
          await sb.from("profiles").update(update).eq("id", userId);
        }
        const { data } = await sb
          .from("profiles")
          .select("cart, wishlist")
          .eq("id", userId)
          .maybeSingle();
        return {
          cart: data?.cart || [],
          wishlist: data?.wishlist || [],
        };
      }
    }
    return mutateLocalStore((store) => {
      const user = store.users.find((u) => u.id === userId);
      if (!user) return null;
      if (patch.cart !== undefined) user.cart = patch.cart;
      if (patch.wishlist !== undefined) user.wishlist = patch.wishlist;
      return {
        cart: user.cart || [],
        wishlist: user.wishlist || [],
      };
    });
  },

  async getProductReviews(productId: string): Promise<ProductReview[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("product_reviews")
          .select("*")
          .eq("product_id", productId)
          .eq("is_approved", true)
          .order("created_at", { ascending: false });
        if (data && data.length > 0) {
          return data.map((r) => ({
            id: r.id,
            productId: r.product_id,
            orderNumber: r.order_number,
            reviewerName: r.reviewer_name,
            rating: r.rating,
            title: r.title,
            comment: r.comment,
            photos: Array.isArray(r.photos) ? r.photos : [],
            isVerifiedPurchase: Boolean(r.is_verified_purchase),
            isApproved: Boolean(r.is_approved),
            createdAt: r.created_at,
          }));
        }
      }
      return SEED_REVIEWS.filter(
        (r) => r.productId === productId && r.isApproved
      ).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    const localReviews = readLocalStore().reviews || [];
    const list =
      localReviews.length > 0 ? localReviews : SEED_REVIEWS;
    return list
      .filter((r) => r.productId === productId && r.isApproved)
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  async getAllReviews(): Promise<ProductReview[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("product_reviews")
          .select("*")
          .order("created_at", { ascending: false });
        if (data && data.length > 0) {
          return data.map((r) => ({
            id: r.id,
            productId: r.product_id,
            orderNumber: r.order_number,
            reviewerName: r.reviewer_name,
            rating: r.rating,
            title: r.title,
            comment: r.comment,
            photos: Array.isArray(r.photos) ? r.photos : [],
            isVerifiedPurchase: Boolean(r.is_verified_purchase),
            isApproved: Boolean(r.is_approved),
            createdAt: r.created_at,
          }));
        }
      }
      return [...SEED_REVIEWS].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    const localReviews = readLocalStore().reviews || [];
    return [...(localReviews.length > 0 ? localReviews : SEED_REVIEWS)].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async submitReview(review: ProductReview): Promise<ProductReview> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const row: Record<string, unknown> = {
          id: review.id,
          product_id: review.productId,
          order_number: review.orderNumber,
          reviewer_name: review.reviewerName,
          rating: review.rating,
          title: review.title,
          comment: review.comment,
          photos: review.photos || [],
          is_verified_purchase: review.isVerifiedPurchase,
          is_approved: review.isApproved,
        };
        let { error } = await sb.from("product_reviews").insert(row);
        if (error && /photos/i.test(error.message)) {
          delete row.photos;
          const retry = await sb.from("product_reviews").insert(row);
          error = retry.error;
        }
        if (error) throw new Error(error.message);
        return review;
      }
    }
    return mutateLocalStore((store) => {
      if (!store.reviews) store.reviews = [];
      store.reviews.unshift(review);
      return review;
    });
  },

  async moderateReview(
    id: string,
    isApproved: boolean
  ): Promise<ProductReview | null> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data, error } = await sb
          .from("product_reviews")
          .update({ is_approved: isApproved })
          .eq("id", id)
          .select("*")
          .maybeSingle();
        if (error) throw new Error(error.message);
        if (data) {
          return {
            id: data.id,
            productId: data.product_id,
            orderNumber: data.order_number,
            reviewerName: data.reviewer_name,
            rating: data.rating,
            title: data.title,
            comment: data.comment,
            photos: Array.isArray(data.photos) ? data.photos : [],
            isVerifiedPurchase: Boolean(data.is_verified_purchase),
            isApproved: Boolean(data.is_approved),
            createdAt: data.created_at,
          };
        }
        return null;
      }
    }
    return mutateLocalStore((store) => {
      const r = (store.reviews || []).find((item) => item.id === id);
      if (!r) return null;
      r.isApproved = isApproved;
      return r;
    });
  },

  async deleteReview(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("product_reviews").delete().eq("id", id);
        if (error) throw new Error(error.message);
        return;
      }
    }
    mutateLocalStore((store) => {
      store.reviews = (store.reviews || []).filter((r) => r.id !== id);
    });
  },

  async getWholesaleInquiries(): Promise<WholesaleInquiry[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("wholesale_inquiries")
          .select("*")
          .order("created_at", { ascending: false });
        if (data) return data.map(mapWholesaleRow);
      }
    }
    return [...(readLocalStore().wholesaleInquiries || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async getWholesaleInquiryByNumber(
    inquiryNumber: string
  ): Promise<WholesaleInquiry | null> {
    const clean = inquiryNumber.trim().toUpperCase();
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data } = await sb
          .from("wholesale_inquiries")
          .select("*")
          .ilike("inquiry_number", clean)
          .maybeSingle();
        if (data) return mapWholesaleRow(data);
      }
    }
    return (
      (readLocalStore().wholesaleInquiries || []).find(
        (w) => w.inquiryNumber.toUpperCase() === clean || w.id === inquiryNumber
      ) || null
    );
  },

  async createWholesaleInquiry(
    inquiry: WholesaleInquiry
  ): Promise<WholesaleInquiry> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        await sb.from("wholesale_inquiries").insert({
          id: inquiry.id,
          inquiry_number: inquiry.inquiryNumber,
          business_name: inquiry.businessName,
          contact_name: inquiry.contactName,
          phone: inquiry.phone,
          email: inquiry.email || null,
          gstin: inquiry.gstin || null,
          city: inquiry.city,
          state: inquiry.state,
          pincode: inquiry.pincode,
          department: inquiry.department,
          transport_preference: inquiry.transportPreference,
          items: inquiry.items,
          total_meters: inquiry.totalMeters,
          estimated_total: inquiry.estimatedTotal,
          quoted_total: inquiry.quotedTotal ?? null,
          notes: inquiry.notes || null,
          admin_notes: inquiry.adminNotes || null,
          status: inquiry.status,
        });
        return inquiry;
      }
    }
    return mutateLocalStore((store) => {
      if (!store.wholesaleInquiries) store.wholesaleInquiries = [];
      store.wholesaleInquiries.unshift(inquiry);
      return inquiry;
    });
  },

  async updateWholesaleInquiry(
    id: string,
    patch: {
      status?: WholesaleInquiryStatus;
      quotedTotal?: number;
      adminNotes?: string;
    }
  ): Promise<WholesaleInquiry | null> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const payload: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        };
        if (patch.status) payload.status = patch.status;
        if (patch.quotedTotal !== undefined) payload.quoted_total = patch.quotedTotal;
        if (patch.adminNotes !== undefined) payload.admin_notes = patch.adminNotes;
        const { data, error } = await sb
          .from("wholesale_inquiries")
          .update(payload)
          .eq("id", id)
          .select("*")
          .maybeSingle();
        if (error) throw new Error(error.message);
        return data ? mapWholesaleRow(data) : null;
      }
    }
    return mutateLocalStore((store) => {
      const target = (store.wholesaleInquiries || []).find((w) => w.id === id);
      if (!target) return null;
      if (patch.status) target.status = patch.status;
      if (patch.quotedTotal !== undefined) target.quotedTotal = patch.quotedTotal;
      if (patch.adminNotes !== undefined) target.adminNotes = patch.adminNotes;
      target.updatedAt = new Date().toISOString();
      return target;
    });
  },

  async deleteWholesaleInquiry(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb
          .from("wholesale_inquiries")
          .delete()
          .eq("id", id);
        if (error) throw new Error(error.message);
        return;
      }
    }
    mutateLocalStore((store) => {
      store.wholesaleInquiries = (store.wholesaleInquiries || []).filter(
        (w) => w.id !== id
      );
    });
  },

  async syncSeedCatalog(): Promise<{
    insertedProducts: number;
    insertedCategories: number;
    insertedReviews: number;
    totalProducts: number;
  }> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const [{ data: existingCats }, { data: existingProds }, { data: existingRevs }] =
          await Promise.all([
            sb.from("categories").select("id"),
            sb.from("products").select("id"),
            sb.from("product_reviews").select("id"),
          ]);

        const existingCatIds = new Set((existingCats || []).map((c) => c.id));
        const existingProdIds = new Set((existingProds || []).map((p) => p.id));
        const existingRevIds = new Set((existingRevs || []).map((r) => r.id));

        const missingCategories = SEED_CATEGORIES.filter(
          (c) => !existingCatIds.has(c.id)
        );
        const missingProducts = SEED_PRODUCTS.filter(
          (p) => !existingProdIds.has(p.id)
        );
        const missingReviews = SEED_REVIEWS.filter(
          (r) => !existingRevIds.has(r.id)
        );

        if (missingCategories.length > 0) {
          const { error: catErr } = await sb.from("categories").upsert(
            missingCategories.map((c) => ({
              id: c.id,
              name: c.name,
              name_hi: c.nameHi || null,
              slug: c.slug,
              route: c.route,
              department: c.department,
              description: c.description,
              image_url: c.imageUrl,
              sort_order: c.sortOrder,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          );
          if (catErr) throw new Error(catErr.message);
        }

        if (missingProducts.length > 0) {
          const { error: prodErr } = await sb.from("products").upsert(
            missingProducts.map((p) => ({
              id: p.id,
              title: p.title,
              title_hi: p.titleHi || null,
              slug: p.slug,
              sku: p.sku,
              category_slug: p.categorySlug,
              category_name: p.categoryName,
              department: p.department,
              price: p.price,
              mrp: p.mrp,
              fabric: p.fabric,
              fabric_details: p.fabricDetails,
              care_instructions: p.careInstructions,
              short_description: p.shortDescription,
              description: p.description,
              images: p.images,
              sizes: p.sizes,
              size_chart_type: p.sizeChartType || "none",
              variants: p.variants,
              stock: p.stock,
              tags: p.tags,
              is_featured: p.isFeatured,
              is_new_arrival: p.isNewArrival,
              is_best_seller: p.isBestSeller,
              is_active: p.isActive,
              delivery_days_min: p.deliveryDaysMin,
              delivery_days_max: p.deliveryDaysMax,
              wholesale_moq_meters: p.wholesaleMoqMeters ?? 8,
              wholesale_rate_per_meter: p.wholesaleRatePerMeter ?? null,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          );
          if (prodErr) throw new Error(prodErr.message);
        }

        await sb.from("coupons").upsert(
          SEED_COUPONS.map((c) => ({
            id: c.id,
            code: c.code,
            description: c.description,
            discount_type: c.discountType,
            discount_value: c.discountValue,
            min_order_amount: c.minOrderAmount,
            max_discount: c.maxDiscount ?? null,
            is_active: c.isActive,
            expires_at: c.expiresAt || null,
          })),
          { onConflict: "id", ignoreDuplicates: true }
        );

        await sb.from("banners").upsert(
          SEED_BANNERS.map((b) => ({
            id: b.id,
            title: b.title,
            subtitle: b.subtitle,
            cta_text: b.ctaText,
            cta_link: b.ctaLink,
            image_url: b.imageUrl,
            placement: b.placement,
            is_active: b.isActive,
            sort_order: b.sortOrder,
          })),
          { onConflict: "id", ignoreDuplicates: true }
        );

        if (missingReviews.length > 0) {
          await sb.from("product_reviews").upsert(
            missingReviews.map((r) => ({
              id: r.id,
              product_id: r.productId,
              order_number: r.orderNumber,
              reviewer_name: r.reviewerName,
              rating: r.rating,
              title: r.title,
              comment: r.comment,
              photos: r.photos || [],
              is_verified_purchase: r.isVerifiedPurchase,
              is_approved: r.isApproved,
              created_at: r.createdAt,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          );
        }

        const { count } = await sb
          .from("products")
          .select("id", { count: "exact", head: true });

        return {
          insertedProducts: missingProducts.length,
          insertedCategories: missingCategories.length,
          insertedReviews: missingReviews.length,
          totalProducts: count ?? existingProdIds.size + missingProducts.length,
        };
      }
    }

    return mutateLocalStore((store) => {
      const catIds = new Set(store.categories.map((c) => c.id));
      const prodIds = new Set(store.products.map((p) => p.id));
      const couponIds = new Set(store.coupons.map((c) => c.id));
      const bannerIds = new Set(store.banners.map((b) => b.id));
      const reviewIds = new Set(store.reviews.map((r) => r.id));

      const missingCats = SEED_CATEGORIES.filter((c) => !catIds.has(c.id));
      const missingProds = SEED_PRODUCTS.filter((p) => !prodIds.has(p.id));
      const missingCoupons = SEED_COUPONS.filter((c) => !couponIds.has(c.id));
      const missingBanners = SEED_BANNERS.filter((b) => !bannerIds.has(b.id));
      const missingReviews = SEED_REVIEWS.filter((r) => !reviewIds.has(r.id));

      store.categories.push(...missingCats);
      store.products.push(...missingProds);
      store.coupons.push(...missingCoupons);
      store.banners.push(...missingBanners);
      store.reviews.push(...missingReviews);

      return {
        insertedProducts: missingProds.length,
        insertedCategories: missingCats.length,
        insertedReviews: missingReviews.length,
        totalProducts: store.products.length,
      };
    });
  },

  async getReturnRequests(): Promise<ReturnRequest[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data, error } = await sb
          .from("return_requests")
          .select("*")
          .order("created_at", { ascending: false });
        if (!error && data) {
          return data.map((r) => ({
            id: r.id,
            requestNumber: r.request_number,
            orderId: r.order_id,
            orderNumber: r.order_number,
            customerName: r.customer_name,
            customerPhone: r.customer_phone,
            action: r.action,
            reason: r.reason,
            details: r.details,
            status: r.status,
            adminNotes: r.admin_notes || undefined,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          }));
        }
      }
    }
    return [...(readLocalStore().returnRequests || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async getReturnRequestsForOrder(orderNumber: string): Promise<ReturnRequest[]> {
    const clean = orderNumber.trim().toUpperCase();
    const all = await this.getReturnRequests();
    return all.filter((r) => r.orderNumber.toUpperCase() === clean);
  },

  async createReturnRequest(req: ReturnRequest): Promise<ReturnRequest> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("return_requests").insert({
          id: req.id,
          request_number: req.requestNumber,
          order_id: req.orderId,
          order_number: req.orderNumber,
          customer_name: req.customerName,
          customer_phone: req.customerPhone,
          action: req.action,
          reason: req.reason,
          details: req.details,
          status: req.status,
          admin_notes: req.adminNotes || null,
          created_at: req.createdAt,
          updated_at: req.updatedAt,
        });
        if (!error) return req;
        if (!/relation|table|schema cache/i.test(error.message)) {
          throw new Error(error.message);
        }
      }
    }
    return mutateLocalStore((store) => {
      if (!store.returnRequests) store.returnRequests = [];
      store.returnRequests.unshift(req);
      return req;
    });
  },

  async updateReturnRequest(
    id: string,
    patch: { status?: ReturnRequestStatus; adminNotes?: string }
  ): Promise<ReturnRequest | null> {
    const updatedAt = new Date().toISOString();
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const payload: Record<string, unknown> = { updated_at: updatedAt };
        if (patch.status) payload.status = patch.status;
        if (patch.adminNotes !== undefined) payload.admin_notes = patch.adminNotes;
        const { data, error } = await sb
          .from("return_requests")
          .update(payload)
          .eq("id", id)
          .select("*")
          .maybeSingle();
        if (!error && data) {
          return {
            id: data.id,
            requestNumber: data.request_number,
            orderId: data.order_id,
            orderNumber: data.order_number,
            customerName: data.customer_name,
            customerPhone: data.customer_phone,
            action: data.action,
            reason: data.reason,
            details: data.details,
            status: data.status,
            adminNotes: data.admin_notes || undefined,
            createdAt: data.created_at,
            updatedAt: data.updated_at,
          };
        }
        if (error && !/relation|table|schema cache/i.test(error.message)) {
          throw new Error(error.message);
        }
      }
    }
    return mutateLocalStore((store) => {
      const target = (store.returnRequests || []).find((r) => r.id === id);
      if (!target) return null;
      if (patch.status) target.status = patch.status;
      if (patch.adminNotes !== undefined) target.adminNotes = patch.adminNotes;
      target.updatedAt = updatedAt;
      return target;
    });
  },

  async deleteReturnRequest(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("return_requests").delete().eq("id", id);
        if (!error) return;
        if (!/relation|table|schema cache/i.test(error.message)) {
          throw new Error(error.message);
        }
      }
    }
    mutateLocalStore((store) => {
      store.returnRequests = (store.returnRequests || []).filter((r) => r.id !== id);
    });
  },

  async getProductQuestions(productId: string): Promise<ProductQuestion[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data, error } = await sb
          .from("product_questions")
          .select("*")
          .eq("product_id", productId)
          .eq("is_approved", true)
          .order("created_at", { ascending: false });
        if (!error && data) {
          return data.map((q) => ({
            id: q.id,
            productId: q.product_id,
            askerName: q.asker_name,
            askerPhone: q.asker_phone || undefined,
            question: q.question,
            answer: q.answer || undefined,
            isApproved: Boolean(q.is_approved),
            createdAt: q.created_at,
            answeredAt: q.answered_at || undefined,
          }));
        }
      }
    }
    return [...(readLocalStore().productQuestions || [])]
      .filter((q) => q.productId === productId && q.isApproved)
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  async getAllProductQuestions(): Promise<ProductQuestion[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data, error } = await sb
          .from("product_questions")
          .select("*")
          .order("created_at", { ascending: false });
        if (!error && data) {
          return data.map((q) => ({
            id: q.id,
            productId: q.product_id,
            askerName: q.asker_name,
            askerPhone: q.asker_phone || undefined,
            question: q.question,
            answer: q.answer || undefined,
            isApproved: Boolean(q.is_approved),
            createdAt: q.created_at,
            answeredAt: q.answered_at || undefined,
          }));
        }
      }
    }
    return [...(readLocalStore().productQuestions || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async submitProductQuestion(q: ProductQuestion): Promise<ProductQuestion> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("product_questions").insert({
          id: q.id,
          product_id: q.productId,
          asker_name: q.askerName,
          asker_phone: q.askerPhone || null,
          question: q.question,
          answer: q.answer || null,
          is_approved: q.isApproved,
          created_at: q.createdAt,
          answered_at: q.answeredAt || null,
        });
        if (!error) return q;
        if (!/relation|table|schema cache/i.test(error.message)) {
          throw new Error(error.message);
        }
      }
    }
    return mutateLocalStore((store) => {
      if (!store.productQuestions) store.productQuestions = [];
      store.productQuestions.unshift(q);
      return q;
    });
  },

  async answerProductQuestion(
    id: string,
    patch: { answer?: string; isApproved?: boolean }
  ): Promise<ProductQuestion | null> {
    const answeredAt =
      patch.answer !== undefined ? new Date().toISOString() : undefined;
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const payload: Record<string, unknown> = {};
        if (patch.answer !== undefined) {
          payload.answer = patch.answer;
          payload.answered_at = answeredAt;
        }
        if (patch.isApproved !== undefined) payload.is_approved = patch.isApproved;
        const { data, error } = await sb
          .from("product_questions")
          .update(payload)
          .eq("id", id)
          .select("*")
          .maybeSingle();
        if (!error && data) {
          return {
            id: data.id,
            productId: data.product_id,
            askerName: data.asker_name,
            askerPhone: data.asker_phone || undefined,
            question: data.question,
            answer: data.answer || undefined,
            isApproved: Boolean(data.is_approved),
            createdAt: data.created_at,
            answeredAt: data.answered_at || undefined,
          };
        }
        if (error && !/relation|table|schema cache/i.test(error.message)) {
          throw new Error(error.message);
        }
      }
    }
    return mutateLocalStore((store) => {
      const target = (store.productQuestions || []).find((q) => q.id === id);
      if (!target) return null;
      if (patch.answer !== undefined) {
        target.answer = patch.answer;
        target.answeredAt = answeredAt;
      }
      if (patch.isApproved !== undefined) target.isApproved = patch.isApproved;
      return target;
    });
  },

  async deleteProductQuestion(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb
          .from("product_questions")
          .delete()
          .eq("id", id);
        if (!error) return;
        if (!/relation|table|schema cache/i.test(error.message)) {
          throw new Error(error.message);
        }
      }
    }
    mutateLocalStore((store) => {
      store.productQuestions = (store.productQuestions || []).filter(
        (q) => q.id !== id
      );
    });
  },

  async getStockNotifications(): Promise<StockNotification[]> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data, error } = await sb
          .from("stock_notifications")
          .select("*")
          .order("created_at", { ascending: false });
        if (!error && data) {
          return data.map((s) => ({
            id: s.id,
            productId: s.product_id,
            productTitle: s.product_title,
            color: s.color || undefined,
            contact: s.contact,
            status: s.status,
            createdAt: s.created_at,
          }));
        }
      }
    }
    return [...(readLocalStore().stockNotifications || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async addStockNotification(item: StockNotification): Promise<StockNotification> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb.from("stock_notifications").insert({
          id: item.id,
          product_id: item.productId,
          product_title: item.productTitle,
          color: item.color || null,
          contact: item.contact,
          status: item.status,
          created_at: item.createdAt,
        });
        if (!error) return item;
        if (!/relation|table|schema cache/i.test(error.message)) {
          throw new Error(error.message);
        }
      }
    }
    return mutateLocalStore((store) => {
      if (!store.stockNotifications) store.stockNotifications = [];
      const dup = store.stockNotifications.find(
        (n) =>
          n.productId === item.productId &&
          (n.color || "") === (item.color || "") &&
          n.contact.toLowerCase() === item.contact.toLowerCase()
      );
      if (dup) return dup;
      store.stockNotifications.unshift(item);
      return item;
    });
  },

  async updateStockNotificationStatus(
    id: string,
    status: "waiting" | "notified"
  ): Promise<StockNotification | null> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { data, error } = await sb
          .from("stock_notifications")
          .update({ status })
          .eq("id", id)
          .select("*")
          .maybeSingle();
        if (!error && data) {
          return {
            id: data.id,
            productId: data.product_id,
            productTitle: data.product_title,
            color: data.color || undefined,
            contact: data.contact,
            status: data.status,
            createdAt: data.created_at,
          };
        }
        if (error && !/relation|table|schema cache/i.test(error.message)) {
          throw new Error(error.message);
        }
      }
    }
    return mutateLocalStore((store) => {
      const target = (store.stockNotifications || []).find((s) => s.id === id);
      if (!target) return null;
      target.status = status;
      return target;
    });
  },

  async deleteStockNotification(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      if (sb) {
        const { error } = await sb
          .from("stock_notifications")
          .delete()
          .eq("id", id);
        if (!error) return;
        if (!/relation|table|schema cache/i.test(error.message)) {
          throw new Error(error.message);
        }
      }
    }
    mutateLocalStore((store) => {
      store.stockNotifications = (store.stockNotifications || []).filter(
        (s) => s.id !== id
      );
    });
  },
};
