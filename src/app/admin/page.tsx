"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Archive,
  BarChart3,
  Bell,
  Building2,
  Download,
  Edit3,
  HelpCircle,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  Package,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { buildAdminProductPayload, normalizeCodPincodes } from "@/lib/admin-helpers";
import { formatINR } from "@/lib/pricing";
import type { MonthlyGstSummary } from "@/lib/gst";
import { buildCustomerWhatsAppDispatchUrl, inferCourierTrackingUrl } from "@/lib/tracking";
import type {
  Banner,
  Category,
  ContactQuery,
  Coupon,
  Order,
  OrderStatus,
  Product,
  ProductQuestion,
  ProductReview,
  ProductVariant,
  ReturnRequest,
  ReturnRequestStatus,
  StockNotification,
  StoreSettings,
  WholesaleInquiry,
  WholesaleInquiryStatus,
} from "@/types/store";

interface AdminOverview {
  stats: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    activeProducts: number;
    lowStockCount: number;
    openQueries: number;
  };
  products: Product[];
  categories: Category[];
  orders: Order[];
  coupons: Coupon[];
  banners: Banner[];
  settings: StoreSettings;
  queries: ContactQuery[];
  reviews: ProductReview[];
  wholesaleInquiries: WholesaleInquiry[];
  newsletter: string[];
  returnRequests?: ReturnRequest[];
  productQuestions?: ProductQuestion[];
  stockNotifications?: StockNotification[];
  gstSummary?: {
    months: MonthlyGstSummary[];
    totals: MonthlyGstSummary;
  };
  integrations?: {
    supabaseConfigured: boolean;
    serviceRoleConfigured: boolean;
    cloudinaryConfigured: boolean;
    razorpayConfigured: boolean;
    razorpayWebhookConfigured: boolean;
    resendEmailConfigured: boolean;
    ga4Configured: boolean;
    metaPixelConfigured: boolean;
    sessionSecretConfigured: boolean;
    storageProvider: "cloudinary" | "supabase-storage" | "local";
  };
}

export default function AdminDashboardPage() {
  const { showToast } = useStore();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);

  // Admin login form state
  const [loginEmail, setLoginEmail] = useState("admin@rkandsons.in");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [tab, setTab] = useState<
    | "products"
    | "orders"
    | "returns"
    | "qa-alerts"
    | "coupons"
    | "banners"
    | "settings"
    | "queries"
    | "reviews"
    | "wholesale"
  >("products");
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus>("all");
  const [orderSearch, setOrderSearch] = useState("");

  // Product editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pTitle, setPTitle] = useState("");
  const [pSku, setPSku] = useState("");
  const [pCategory, setPCategory] = useState("unstitched-cotton-suit-material");
  const [pPrice, setPPrice] = useState("899");
  const [pMrp, setPMrp] = useState("1299");
  const [pFabric, setPFabric] = useState("100% Pure Cotton");
  const [pFabricDetails, setPFabricDetails] = useState("");
  const [pCareInstructions, setPCareInstructions] = useState("");
  const [pStock, setPStock] = useState("25");
  const [pSizes, setPSizes] = useState("Unstitched 3-Pc Set (2.5m + 2.5m + 2.25m)");
  const [pSizeChartType, setPSizeChartType] =
    useState<NonNullable<Product["sizeChartType"]>>("unstitched-suit");
  const [pColor, setPColor] = useState("Royal Maroon");
  const [pColorHex, setPColorHex] = useState("#6B1D2F");
  const [pExtraVariants, setPExtraVariants] = useState<ProductVariant[]>([]);
  const [pImage, setPImage] = useState("/images/products/cotton-suit-jaipur.jpg");
  const [pImages, setPImages] = useState<[string, string, string, string]>([
    "/images/products/cotton-suit-jaipur.jpg",
    "",
    "",
    "",
  ]);
  const [pShortDesc, setPShortDesc] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pFeatured, setPFeatured] = useState(true);
  const [pNew, setPNew] = useState(true);
  const [pBest, setPBest] = useState(false);
  const [pActive, setPActive] = useState(true);
  const [pWholesaleMoq, setPWholesaleMoq] = useState("8");
  const [pWholesaleRate, setPWholesaleRate] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);

  // Banner form state
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bTitle, setBTitle] = useState("");
  const [bSubtitle, setBSubtitle] = useState("");
  const [bCtaText, setBCtaText] = useState("Shop Now");
  const [bCtaLink, setBCtaLink] = useState("/shop");
  const [bImageUrl, setBImageUrl] = useState("/images/hero-banner.jpg");
  const [uploadingBannerImg, setUploadingBannerImg] = useState(false);
  const [bPlacement, setBPlacement] = useState<Banner["placement"]>("hero");
  const [bActive, setBActive] = useState(true);

  // Coupon form state
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [cCode, setCCode] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cType, setCType] = useState<"percentage" | "flat">("percentage");
  const [cVal, setCVal] = useState("10");
  const [cMin, setCMin] = useState("999");
  const [cMaxDiscount, setCMaxDiscount] = useState("");
  const [cActive, setCActive] = useState(true);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<StoreSettings | null>(null);
  const [codPinsText, setCodPinsText] = useState("");

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401 || res.status === 403) {
        setAuthRequired(true);
        setData(null);
      } else if (res.ok) {
        const json = (await res.json()) as AdminOverview;
        setAuthRequired(false);
        setData(json);
        setSettingsForm(json.settings);
        setCodPinsText(json.settings.codAllowedPincodes.join(", "));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const toastId = showToast("Signing in to Admin Panel...", "pending");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error || "Invalid login";
        setLoginError(msg);
        showToast(msg, "error", { id: toastId });
        return;
      }
      if (json.user?.role !== "admin") {
        const msg = "This account does not have admin privileges.";
        setLoginError(msg);
        showToast(msg, "error", { id: toastId });
        return;
      }
      showToast("Signed in to Admin Panel", "success", { id: toastId });
      fetchOverview();
    } catch {
      const msg = "Network error while signing in";
      setLoginError(msg);
      showToast(msg, "error", { id: toastId });
    }
  };

  const handleAdminLogout = async () => {
    const toastId = showToast("Signing out...", "pending");
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setData(null);
      setAuthRequired(true);
      showToast("Signed out of Admin Panel", "info", { id: toastId });
    } catch {
      showToast("Could not sign out cleanly", "error", { id: toastId });
    }
  };

  const resetProductForm = () => {
    setEditingId(null);
    setPTitle("");
    setPSku("");
    setPCategory("unstitched-cotton-suit-material");
    setPPrice("899");
    setPMrp("1299");
    setPFabric("100% Pure Cotton");
    setPFabricDetails("");
    setPCareInstructions("");
    setPStock("25");
    setPSizes("Unstitched 3-Pc Set (2.5m + 2.5m + 2.25m)");
    setPSizeChartType("unstitched-suit");
    setPColor("Royal Maroon");
    setPColorHex("#6B1D2F");
    setPExtraVariants([]);
    setPImage("/images/products/cotton-suit-jaipur.jpg");
    setPImages(["/images/products/cotton-suit-jaipur.jpg", "", "", ""]);
    setPShortDesc("");
    setPDesc("");
    setPFeatured(true);
    setPNew(true);
    setPBest(false);
    setPActive(true);
    setPWholesaleMoq("8");
    setPWholesaleRate("");
  };

  const syncImageSlotsToText = (slots: [string, string, string, string]) => {
    setPImages(slots);
    const joined = slots
      .map((s) => s.trim())
      .filter(Boolean)
      .join(", ");
    setPImage(joined || "/images/products/cotton-suit-jaipur.jpg");
  };

  const updateImageSlot = (index: number, url: string) => {
    const next: [string, string, string, string] = [...pImages] as [
      string,
      string,
      string,
      string,
    ];
    next[index] = url;
    syncImageSlotsToText(next);
  };

  const startEditProduct = (p: Product) => {
    setEditingId(p.id);
    setPTitle(p.title);
    setPSku(p.sku);
    setPCategory(p.categorySlug);
    setPPrice(String(p.price));
    setPMrp(String(p.mrp));
    setPFabric(p.fabric);
    setPFabricDetails(p.fabricDetails || "");
    setPCareInstructions(p.careInstructions || "");
    setPStock(String(p.stock));
    setPSizes(p.sizes.join(", "));
    setPSizeChartType(p.sizeChartType || "none");
    setPColor(p.variants[0]?.colorName || "Default");
    setPColorHex(p.variants[0]?.colorHex || "#6B1D2F");
    setPExtraVariants(p.variants.slice(1));
    setPImage(p.images.join(", ") || "/images/products/cotton-suit-jaipur.jpg");
    setPImages([
      p.images[0] || "",
      p.images[1] || "",
      p.images[2] || "",
      p.images[3] || "",
    ]);
    setPShortDesc(p.shortDescription);
    setPDesc(p.description);
    setPFeatured(p.isFeatured);
    setPNew(p.isNewArrival);
    setPBest(p.isBestSeller);
    setPActive(p.isActive);
    setPWholesaleMoq(String(p.wholesaleMoqMeters ?? 8));
    setPWholesaleRate(p.wholesaleRatePerMeter ? String(p.wholesaleRatePerMeter) : "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const uploadAssetFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onBusyChange: (busy: boolean) => void,
    onSuccessUrl: (url: string) => void
  ) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      showToast("Image must be smaller than 4 MB.", "error");
      inputEl.value = "";
      return;
    }

    onBusyChange(true);
    const toastId = showToast(`Uploading "${file.name}"...`, "pending");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.url) {
        onSuccessUrl(json.url);
        showToast("Image uploaded successfully", "success", { id: toastId });
      } else {
        showToast(json.error || "Image upload failed", "error", { id: toastId });
      }
    } catch {
      showToast("Network error during image upload", "error", { id: toastId });
    } finally {
      onBusyChange(false);
      inputEl.value = "";
    }
  };

  const handleSlotImageUpload = (
    slotIdx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) =>
    uploadAssetFile(
      e,
      (busy) => setUploadingSlot(busy ? slotIdx : null),
      (url) => updateImageSlot(slotIdx, url)
    );

  const handleBannerImageUpload = (e: React.ChangeEvent<HTMLInputElement>) =>
    uploadAssetFile(e, setUploadingBannerImg, (url) => setBImageUrl(url));

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    const toastId = showToast(
      editingId ? "Updating product..." : "Creating product...",
      "pending"
    );
    try {
      const payload = buildAdminProductPayload({
        title: pTitle,
        sku: pSku,
        categorySlug: pCategory,
        price: pPrice,
        mrp: pMrp,
        fabric: pFabric,
        fabricDetails: pFabricDetails,
        careInstructions: pCareInstructions,
        shortDescription: pShortDesc,
        description: pDesc,
        imagesText: pImage,
        sizesText: pSizes,
        sizeChartType: pSizeChartType,
        primaryColor: pColor,
        primaryColorHex: pColorHex,
        extraVariants: pExtraVariants,
        stock: pStock,
        isFeatured: pFeatured,
        isNewArrival: pNew,
        isBestSeller: pBest,
        isActive: pActive,
        wholesaleMoqMeters: pWholesaleMoq,
        wholesaleRatePerMeter: pWholesaleRate,
      });

      const url = editingId ? `/api/products/${editingId}` : "/api/products";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(json.error || "Unable to save product", "error", { id: toastId });
      } else {
        showToast(editingId ? "Product updated!" : "Product created!", "success", {
          id: toastId,
        });
        resetProductForm();
        fetchOverview();
      }
    } catch {
      showToast("Network error while saving product", "error", { id: toastId });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleArchiveProduct = async (id: string) => {
    const toastId = showToast("Archiving product...", "pending");
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Product archived", "success", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to archive product", "error", { id: toastId });
      }
    } catch {
      showToast("Network error archiving product", "error", { id: toastId });
    }
  };

  const handleHardDeleteProduct = async (id: string, title: string) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Permanently delete "${title}" from catalog? This cannot be undone.`)
    ) {
      return;
    }
    const toastId = showToast("Deleting product permanently...", "pending");
    try {
      const res = await fetch(`/api/products/${id}?hard=true`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Product permanently deleted", "info", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to delete product", "error", { id: toastId });
      }
    } catch {
      showToast("Network error deleting product", "error", { id: toastId });
    }
  };

  const handleSyncCatalog = async () => {
    setSyncingCatalog(true);
    const toastId = showToast("Syncing 14-product catalog & verified reviews...", "pending");
    try {
      const res = await fetch("/api/admin/products/sync", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(
          `Synced! +${json.insertedProducts ?? 0} products, +${json.insertedReviews ?? 0} reviews (Total: ${json.totalProducts ?? 14})`,
          "success",
          { id: toastId }
        );
        fetchOverview();
      } else {
        showToast(json.error || "Catalog sync failed", "error", { id: toastId });
      }
    } catch {
      showToast("Network error syncing catalog", "error", { id: toastId });
    } finally {
      setSyncingCatalog(false);
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    orderStatus: OrderStatus,
    trackingNumber: string,
    trackingUrl: string
  ) => {
    const toastId = showToast("Updating order status...", "pending");
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, orderStatus, trackingNumber, trackingUrl }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Order updated", "success", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to update order", "error", { id: toastId });
      }
    } catch {
      showToast("Network error updating order", "error", { id: toastId });
    }
  };

  const resetCouponForm = () => {
    setEditingCouponId(null);
    setCCode("");
    setCDesc("");
    setCType("percentage");
    setCVal("10");
    setCMin("999");
    setCMaxDiscount("");
    setCActive(true);
  };

  const startEditCoupon = (cpn: Coupon) => {
    setEditingCouponId(cpn.id);
    setCCode(cpn.code);
    setCDesc(cpn.description);
    setCType(cpn.discountType);
    setCVal(String(cpn.discountValue));
    setCMin(String(cpn.minOrderAmount));
    setCMaxDiscount(cpn.maxDiscount ? String(cpn.maxDiscount) : "");
    setCActive(cpn.isActive);
  };

  const handleToggleCouponActive = async (cpn: Coupon) => {
    const toastId = showToast(
      cpn.isActive ? `Pausing ${cpn.code}...` : `Activating ${cpn.code}...`,
      "pending"
    );
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...cpn, isActive: !cpn.isActive }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(
          !cpn.isActive ? `${cpn.code} activated` : `${cpn.code} paused`,
          "success",
          { id: toastId }
        );
        fetchOverview();
      } else {
        showToast(json.error || "Failed to update coupon", "error", { id: toastId });
      }
    } catch {
      showToast("Network error updating coupon", "error", { id: toastId });
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const toastId = showToast("Saving coupon...", "pending");
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingCouponId || undefined,
          code: cCode,
          description: cDesc,
          discountType: cType,
          discountValue: Number(cVal),
          minOrderAmount: Number(cMin),
          maxDiscount: cMaxDiscount ? Number(cMaxDiscount) : undefined,
          isActive: cActive,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(editingCouponId ? "Coupon updated" : "Coupon saved", "success", {
          id: toastId,
        });
        resetCouponForm();
        fetchOverview();
      } else {
        showToast(json.error || "Failed to save coupon", "error", { id: toastId });
      }
    } catch {
      showToast("Network error saving coupon", "error", { id: toastId });
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    const toastId = showToast("Deleting coupon...", "pending");
    try {
      const res = await fetch(`/api/admin/coupons?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Coupon deleted", "info", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to delete coupon", "error", { id: toastId });
      }
    } catch {
      showToast("Network error deleting coupon", "error", { id: toastId });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    const toastId = showToast("Saving store settings...", "pending");
    try {
      const pins = normalizeCodPincodes(codPinsText);
      setCodPinsText(pins.join(", "));
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settingsForm, codAllowedPincodes: pins }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Store settings updated!", "success", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to save settings", "error", { id: toastId });
      }
    } catch {
      showToast("Network error saving settings", "error", { id: toastId });
    }
  };

  const handleQueryStatus = async (id: string, status: ContactQuery["status"]) => {
    const toastId = showToast("Updating query status...", "pending");
    try {
      const res = await fetch("/api/admin/queries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Query status updated", "success", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to update query", "error", { id: toastId });
      }
    } catch {
      showToast("Network error updating query", "error", { id: toastId });
    }
  };

  const resetBannerForm = () => {
    setEditingBannerId(null);
    setBTitle("");
    setBSubtitle("");
    setBCtaText("Shop Now");
    setBCtaLink("/shop");
    setBImageUrl("/images/hero-banner.jpg");
    setBPlacement("hero");
    setBActive(true);
  };

  const startEditBanner = (b: Banner) => {
    setEditingBannerId(b.id);
    setBTitle(b.title);
    setBSubtitle(b.subtitle);
    setBCtaText(b.ctaText);
    setBCtaLink(b.ctaLink);
    setBImageUrl(b.imageUrl);
    setBPlacement(b.placement);
    setBActive(b.isActive);
  };

  const handleToggleBannerActive = async (b: Banner) => {
    const toastId = showToast(
      b.isActive ? "Pausing banner..." : "Activating banner...",
      "pending"
    );
    try {
      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...b, isActive: !b.isActive }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(!b.isActive ? "Banner activated" : "Banner paused", "success", {
          id: toastId,
        });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to update banner", "error", { id: toastId });
      }
    } catch {
      showToast("Network error updating banner", "error", { id: toastId });
    }
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const toastId = showToast("Saving banner...", "pending");
    try {
      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingBannerId || undefined,
          title: bTitle,
          subtitle: bSubtitle,
          ctaText: bCtaText,
          ctaLink: bCtaLink,
          imageUrl: bImageUrl || "/images/hero-banner.jpg",
          placement: bPlacement,
          isActive: bActive,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(editingBannerId ? "Banner updated" : "Banner saved", "success", {
          id: toastId,
        });
        resetBannerForm();
        fetchOverview();
      } else {
        showToast(json.error || "Failed to save banner", "error", { id: toastId });
      }
    } catch {
      showToast("Network error saving banner", "error", { id: toastId });
    }
  };

  const handleDeleteBanner = async (id: string) => {
    const toastId = showToast("Deleting banner...", "pending");
    try {
      const res = await fetch(`/api/admin/banners?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Banner deleted", "info", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to delete banner", "error", { id: toastId });
      }
    } catch {
      showToast("Network error deleting banner", "error", { id: toastId });
    }
  };

  const handleModerateReview = async (id: string, isApproved: boolean) => {
    const toastId = showToast("Updating review visibility...", "pending");
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isApproved }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(
          isApproved ? "Review approved & published" : "Review hidden",
          "success",
          { id: toastId }
        );
        fetchOverview();
      } else {
        showToast(json.error || "Failed to update review", "error", { id: toastId });
      }
    } catch {
      showToast("Network error updating review", "error", { id: toastId });
    }
  };

  const handleDeleteReview = async (id: string) => {
    const toastId = showToast("Deleting review...", "pending");
    try {
      const res = await fetch(`/api/admin/reviews?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Review deleted", "info", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to delete review", "error", { id: toastId });
      }
    } catch {
      showToast("Network error deleting review", "error", { id: toastId });
    }
  };

  const handleSaveWholesale = async (
    id: string,
    status: WholesaleInquiryStatus,
    quotedTotal: string,
    adminNotes: string
  ) => {
    const toastId = showToast("Updating wholesale quote...", "pending");
    try {
      const res = await fetch("/api/admin/wholesale", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          status,
          quotedTotal: quotedTotal ? Number(quotedTotal) : undefined,
          adminNotes,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Wholesale inquiry updated", "success", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to update wholesale inquiry", "error", {
          id: toastId,
        });
      }
    } catch {
      showToast("Network error updating wholesale inquiry", "error", { id: toastId });
    }
  };

  const handleDeleteWholesale = async (id: string) => {
    const toastId = showToast("Removing wholesale inquiry...", "pending");
    try {
      const res = await fetch(`/api/admin/wholesale?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Wholesale inquiry removed", "info", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to remove wholesale inquiry", "error", {
          id: toastId,
        });
      }
    } catch {
      showToast("Network error removing wholesale inquiry", "error", { id: toastId });
    }
  };

  const handleRemoveSubscriber = async (contact: string) => {
    const toastId = showToast("Removing subscriber...", "pending");
    try {
      const res = await fetch(
        `/api/admin/newsletter?contact=${encodeURIComponent(contact)}`,
        { method: "DELETE" }
      );
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Subscriber removed", "info", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to remove subscriber", "error", { id: toastId });
      }
    } catch {
      showToast("Network error removing subscriber", "error", { id: toastId });
    }
  };

  const handleSaveReturn = async (
    id: string,
    status: ReturnRequestStatus,
    adminNotes: string
  ) => {
    const toastId = showToast("Updating return request...", "pending");
    try {
      const res = await fetch("/api/admin/returns", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status, adminNotes }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast("Return request updated", "success", { id: toastId });
        fetchOverview();
      } else {
        showToast(json.error || "Failed to update return request", "error", { id: toastId });
      }
    } catch {
      showToast("Network error updating return request", "error", { id: toastId });
    }
  };

  const handleDeleteReturn = async (id: string) => {
    const toastId = showToast("Removing return request...", "pending");
    try {
      const res = await fetch(`/api/admin/returns?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast("Return request deleted", "info", { id: toastId });
        fetchOverview();
      } else {
        showToast("Failed to delete return request", "error", { id: toastId });
      }
    } catch {
      showToast("Network error deleting return request", "error", { id: toastId });
    }
  };

  const handleAnswerQuestion = async (
    id: string,
    answer: string,
    isApproved: boolean
  ) => {
    const toastId = showToast("Saving fabric Q&A...", "pending");
    try {
      const res = await fetch("/api/admin/questions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, answer, isApproved }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(
          isApproved ? "Answer published to product page" : "Question saved/hidden",
          "success",
          { id: toastId }
        );
        fetchOverview();
      } else {
        showToast(json.error || "Failed to update question", "error", { id: toastId });
      }
    } catch {
      showToast("Network error updating question", "error", { id: toastId });
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    const toastId = showToast("Deleting question...", "pending");
    try {
      const res = await fetch(`/api/admin/questions?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast("Question deleted", "info", { id: toastId });
        fetchOverview();
      } else {
        showToast("Failed to delete question", "error", { id: toastId });
      }
    } catch {
      showToast("Network error deleting question", "error", { id: toastId });
    }
  };

  const handleUpdateStockAlert = async (
    id: string,
    status: "waiting" | "notified"
  ) => {
    const toastId = showToast("Updating restock alert...", "pending");
    try {
      const res = await fetch("/api/admin/stock-alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        showToast(`Marked as ${status}`, "success", { id: toastId });
        fetchOverview();
      } else {
        showToast("Failed to update alert", "error", { id: toastId });
      }
    } catch {
      showToast("Network error updating alert", "error", { id: toastId });
    }
  };

  const handleDeleteStockAlert = async (id: string) => {
    const toastId = showToast("Removing alert...", "pending");
    try {
      const res = await fetch(
        `/api/admin/stock-alerts?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        showToast("Alert removed", "info", { id: toastId });
        fetchOverview();
      } else {
        showToast("Failed to remove alert", "error", { id: toastId });
      }
    } catch {
      showToast("Network error removing alert", "error", { id: toastId });
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-ink-500">
        Loading Admin Dashboard...
      </div>
    );
  }

  if (authRequired || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-3xl border border-ivory-300 bg-white p-7 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
          <div className="flex items-center gap-2 text-maroon-600 dark:text-gold-300">
            <ShieldCheck className="h-6 w-6" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Role-Protected Access
            </span>
          </div>
          <h1 className="mt-2 font-serif text-2xl font-bold">
            R K &amp; Sons Admin Login
          </h1>
          <p className="mt-1 text-xs text-ink-500">
            Sign in with your administrator email &amp; password.
          </p>
          {loginError && (
            <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">
              {loginError}
            </p>
          )}
          <form onSubmit={handleAdminLogin} className="mt-5 space-y-3.5">
            <input
              required
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="admin@rkandsons.in"
              className="h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-sm dark:border-ink-700 dark:bg-[#292320]"
            />
            <input
              required
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Admin Password"
              className="h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-sm dark:border-ink-700 dark:bg-[#292320]"
            />
            <button
              type="submit"
              className="h-11 w-full rounded-xl bg-maroon-600 text-sm font-bold text-white hover:bg-maroon-700"
            >
              Sign In to Admin Panel
            </button>
          </form>
          {(process.env.NODE_ENV !== "production" ||
            process.env.NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS === "true") && (
            <p className="mt-4 text-[11px] text-ink-500">
              Default demo admin: <code>admin@rkandsons.in</code> / <code>RkSons@Tanda2026</code>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-ink-900 dark:text-ivory-50">
            R K &amp; Sons — Store Admin Panel
          </h1>
          <p className="text-xs text-ink-500 dark:text-ink-300">
            Manage products, variants, orders, tracking, coupons, shipping, COD PINs &amp; inquiries
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingCatalog}
            onClick={handleSyncCatalog}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-gold-400 bg-gold-50 px-4 text-xs font-bold text-maroon-800 hover:bg-gold-100 disabled:opacity-60 dark:border-gold-500/40 dark:bg-gold-950/30 dark:text-gold-300"
          >
            <Sparkles className="h-4 w-4 text-gold-600 dark:text-gold-400" />
            {syncingCatalog ? "Syncing..." : "Sync Default 14 Products"}
          </button>
          <a
            href="/api/admin/orders/export"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-4 text-xs font-bold hover:bg-ivory-100 dark:border-ink-700 dark:bg-[#201B18]"
          >
            <Download className="h-4 w-4 text-maroon-600" /> Export Orders CSV
          </a>
          <a
            href="/api/admin/products/export"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-4 text-xs font-bold hover:bg-ivory-100 dark:border-ink-700 dark:bg-[#201B18]"
          >
            <Download className="h-4 w-4 text-maroon-600" /> Export Inventory CSV
          </a>
          <a
            href="/api/admin/gst/export"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            <BarChart3 className="h-4 w-4" /> Export GSTR-1 GST CSV
          </a>
          <button
            type="button"
            onClick={fetchOverview}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-maroon-600 px-4 text-xs font-bold text-white"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-4 text-xs font-bold text-ink-800 hover:bg-ivory-100 dark:border-ink-700 dark:bg-[#201B18] dark:text-ivory-100"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Total Revenue", val: formatINR(data.stats.totalRevenue) },
          { label: "Total Orders", val: String(data.stats.totalOrders) },
          { label: "Pending / Confirmed", val: String(data.stats.pendingOrders) },
          { label: "Active Products", val: String(data.stats.activeProducts) },
          { label: "Low Stock (≤10)", val: String(data.stats.lowStockCount) },
          { label: "New Queries", val: String(data.stats.openQueries) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
          >
            <p className="text-xs text-ink-500 dark:text-ink-300">{kpi.label}</p>
            <p className="mt-1 text-xl font-extrabold text-maroon-700 dark:text-gold-300">
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* Department & Wholesale Quick Analytics */}
      {(() => {
        const validOrders = data.orders.filter(
          (o) => o.orderStatus !== "cancelled" && o.orderStatus !== "refunded"
        );
        const deptSales = { men: 0, women: 0, home: 0 };
        validOrders.forEach((o) =>
          o.items.forEach((item) => {
            deptSales[item.department] =
              (deptSales[item.department] || 0) + item.price * item.quantity;
          })
        );
        const wholesaleMeters = (data.wholesaleInquiries || []).reduce(
          (s, w) => s + w.totalMeters,
          0
        );
        const totalDeptSales = Math.max(1, deptSales.men + deptSales.women + deptSales.home);
        const gstTotals = data.gstSummary?.totals;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-ivory-300 bg-ivory-50 p-3.5 text-xs dark:border-ink-700/60 dark:bg-[#201B18]">
                <p className="text-ink-500">Men&apos;s Dept Sales</p>
                <p className="mt-0.5 text-base font-extrabold">{formatINR(deptSales.men)}</p>
              </div>
              <div className="rounded-2xl border border-ivory-300 bg-ivory-50 p-3.5 text-xs dark:border-ink-700/60 dark:bg-[#201B18]">
                <p className="text-ink-500">Women&apos;s Suits Sales</p>
                <p className="mt-0.5 text-base font-extrabold">{formatINR(deptSales.women)}</p>
              </div>
              <div className="rounded-2xl border border-ivory-300 bg-ivory-50 p-3.5 text-xs dark:border-ink-700/60 dark:bg-[#201B18]">
                <p className="text-ink-500">Home &amp; Bedsheets</p>
                <p className="mt-0.5 text-base font-extrabold">{formatINR(deptSales.home)}</p>
              </div>
              <div className="rounded-2xl border border-gold-300/60 bg-ivory-50 p-3.5 text-xs dark:border-gold-400/30 dark:bg-[#201B18]">
                <p className="text-ink-500">Wholesale Quotes Demand</p>
                <p className="mt-0.5 text-base font-extrabold text-maroon-700 dark:text-gold-300">
                  {wholesaleMeters} Mtr ({data.wholesaleInquiries?.length || 0} quotes)
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card space-y-2.5 dark:border-ink-700/60 dark:bg-[#201B18]">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-ink-900 dark:text-ivory-100">
                    <BarChart3 className="h-4 w-4 text-maroon-600" /> Category Revenue Mix
                  </span>
                  <span className="text-ink-500">{validOrders.length} active orders</span>
                </div>
                {[
                  { label: "Women's Suits", value: deptSales.women, color: "bg-maroon-600" },
                  { label: "Men's Wear", value: deptSales.men, color: "bg-gold-500" },
                  { label: "Home Furnishings", value: deptSales.home, color: "bg-emerald-600" },
                ].map((bar) => {
                  const pct = Math.round((bar.value / totalDeptSales) * 100);
                  return (
                    <div key={bar.label} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-semibold text-ink-700 dark:text-ink-200">
                          {bar.label}
                        </span>
                        <span className="font-mono font-bold">
                          {formatINR(bar.value)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-ivory-200 dark:bg-[#292320]">
                        <div
                          className={`h-full rounded-full ${bar.color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {gstTotals && (
                <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card space-y-2 dark:border-ink-700/60 dark:bg-[#201B18]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-ink-900 dark:text-ivory-100">
                      5% Textile GST Summary (HSN 5208 / 5407)
                    </span>
                    <a
                      href="/api/admin/gst/export"
                      className="font-bold text-maroon-600 hover:underline dark:text-gold-300"
                    >
                      Download GSTR-1 CSV →
                    </a>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-ivory-50 p-2.5 dark:bg-[#292320]">
                      <p className="text-[11px] text-ink-500">Taxable Value</p>
                      <p className="font-bold">{formatINR(gstTotals.taxableValue)}</p>
                    </div>
                    <div className="rounded-xl bg-ivory-50 p-2.5 dark:bg-[#292320]">
                      <p className="text-[11px] text-ink-500">Total 5% GST</p>
                      <p className="font-bold text-maroon-700 dark:text-gold-300">
                        {formatINR(gstTotals.totalGst)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-ivory-50 p-2.5 dark:bg-[#292320]">
                      <p className="text-[11px] text-ink-500">UP Intra (CGST+SGST)</p>
                      <p className="font-bold">
                        {formatINR(gstTotals.cgst + gstTotals.sgst)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-ivory-50 p-2.5 dark:bg-[#292320]">
                      <p className="text-[11px] text-ink-500">Outside UP (IGST)</p>
                      <p className="font-bold">{formatINR(gstTotals.igst)}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar border-b border-ivory-300 pb-3 dark:border-ink-700">
        {(
          [
            ["products", "Products & Stock"],
            ["orders", "Orders & Tracking"],
            ["returns", `Returns (${data.returnRequests?.length || 0})`],
            [
              "qa-alerts",
              `Q&A & Restock (${(data.productQuestions?.length || 0) + (data.stockNotifications?.length || 0)})`,
            ],
            ["coupons", "Coupons"],
            ["banners", "Banners"],
            ["settings", "Shipping & COD"],
            ["queries", "Customer Queries"],
            ["reviews", "Verified Reviews"],
            ["wholesale", "Wholesale / Bulk"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
              tab === key
                ? "bg-maroon-600 text-white"
                : "bg-white text-ink-700 hover:bg-ivory-200 dark:bg-[#201B18] dark:text-ivory-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: PRODUCTS */}
      {tab === "products" && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveProduct}
            className="space-y-3.5 rounded-3xl border border-ivory-300 bg-white p-5 shadow-card lg:col-span-5 dark:border-ink-700/60 dark:bg-[#201B18]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold">
                {editingId ? "Edit Product" : "Add New Product"}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="text-xs font-bold text-maroon-600 underline"
                >
                  + New Instead
                </button>
              )}
            </div>

            <input
              required
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
              placeholder="Product Title (e.g. Pure Cotton Printed Suit)"
              className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                required
                value={pSku}
                onChange={(e) => setPSku(e.target.value.toUpperCase())}
                placeholder="SKU (RKS-WCS-105)"
                className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm uppercase dark:border-ink-700 dark:bg-[#292320]"
              />
              <select
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value)}
                className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
              >
                {data.categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-bold">Sale Price (₹)</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  className="mt-0.5 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">MRP (₹)</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={pMrp}
                  onChange={(e) => setPMrp(e.target.value)}
                  className="mt-0.5 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Stock Qty</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  className="mt-0.5 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold">Wholesale MOQ (Mtr, Min 8)</label>
                <input
                  type="number"
                  min={8}
                  max={50}
                  value={pWholesaleMoq}
                  onChange={(e) => setPWholesaleMoq(e.target.value)}
                  className="mt-0.5 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold">Base Wholesale ₹/Mtr (Optional)</label>
                <input
                  type="number"
                  min={20}
                  value={pWholesaleRate}
                  onChange={(e) => setPWholesaleRate(e.target.value)}
                  placeholder="Auto from MRP/Sale"
                  className="mt-0.5 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
            </div>

            <input
              required
              value={pFabric}
              onChange={(e) => setPFabric(e.target.value)}
              placeholder="Fabric (e.g. 100% Pure Cambric Cotton)"
              className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
            />

            <input
              required
              value={pSizes}
              onChange={(e) => setPSizes(e.target.value)}
              placeholder="Sizes/Cuts comma-separated (M, L, XL)"
              className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
            />

            <div className="space-y-2 rounded-2xl border border-ivory-200 bg-ivory-50/70 p-3 dark:border-ink-700/60 dark:bg-[#292320]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-600 dark:text-ink-300">
                  Color Variants
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPExtraVariants((prev) => [
                      ...prev,
                      {
                        colorName: `Shade ${prev.length + 2}`,
                        colorHex: "#1E3A5F",
                        skuSuffix: `V${prev.length + 2}`,
                        stock: 10,
                      },
                    ])
                  }
                  className="text-xs font-bold text-maroon-600 hover:underline dark:text-gold-300"
                >
                  + Add Color
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  value={pColor}
                  onChange={(e) => setPColor(e.target.value)}
                  placeholder="Primary Color Name"
                  className="h-9 rounded-xl border border-ivory-300 bg-white px-3 text-xs dark:border-ink-700 dark:bg-[#201B18]"
                />
                <input
                  value={pColorHex}
                  onChange={(e) => setPColorHex(e.target.value)}
                  placeholder="#6B1D2F"
                  className="h-9 rounded-xl border border-ivory-300 bg-white px-3 text-xs dark:border-ink-700 dark:bg-[#201B18]"
                />
              </div>

              {pExtraVariants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-1.5">
                  <input
                    value={v.colorName}
                    onChange={(e) =>
                      setPExtraVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, colorName: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Color"
                    className="col-span-5 h-9 rounded-xl border border-ivory-300 bg-white px-2.5 text-xs dark:border-ink-700 dark:bg-[#201B18]"
                  />
                  <input
                    value={v.colorHex}
                    onChange={(e) =>
                      setPExtraVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, colorHex: e.target.value } : item
                        )
                      )
                    }
                    placeholder="#Hex"
                    className="col-span-3 h-9 rounded-xl border border-ivory-300 bg-white px-2 text-xs font-mono dark:border-ink-700 dark:bg-[#201B18]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={v.stock}
                    onChange={(e) =>
                      setPExtraVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, stock: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="Qty"
                    className="col-span-2 h-9 rounded-xl border border-ivory-300 bg-white px-2 text-xs dark:border-ink-700 dark:bg-[#201B18]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPExtraVariants((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove color variant"
                    className="col-span-2 flex h-9 items-center justify-center rounded-xl text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <select
              value={pSizeChartType}
              onChange={(e) =>
                setPSizeChartType(
                  e.target.value as NonNullable<Product["sizeChartType"]>
                )
              }
              aria-label="Size chart template"
              className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
            >
              <option value="unstitched-suit">Size Chart: Unstitched Suit</option>
              <option value="mens-shirt">Size Chart: Men&apos;s Shirt</option>
              <option value="mens-pant">Size Chart: Men&apos;s Pant</option>
              <option value="mens-kurta">Size Chart: Men&apos;s Kurta</option>
              <option value="bedsheet">Size Chart: Bedsheet</option>
              <option value="none">Size Chart: None</option>
            </select>

            <div className="space-y-2.5 rounded-2xl border border-ivory-200 bg-ivory-50/70 p-3 dark:border-ink-700 dark:bg-[#191513]">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold">
                  4-Slot Product Photos (Front, Back, Close-Up, Texture — Max 4 MB each)
                </label>
                <span className="text-[10px] font-semibold text-ink-500">
                  {pImages.filter((s) => s.trim()).length}/4 added
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {["Slot 1: Front View", "Slot 2: Back / Fold", "Slot 3: Close-Up", "Slot 4: Fabric Texture"].map(
                  (slotLabel, idx) => (
                    <div
                      key={slotLabel}
                      className="space-y-1.5 rounded-xl border border-ivory-300 bg-white p-2 dark:border-ink-700 dark:bg-[#201B18]"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold text-ink-600 dark:text-ink-300">
                        <span>{slotLabel}</span>
                        {pImages[idx] && (
                          <button
                            type="button"
                            onClick={() => updateImageSlot(idx, "")}
                            className="text-red-600 hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {pImages[idx] ? (
                          <img
                            src={pImages[idx]}
                            alt={slotLabel}
                            className="h-9 w-9 shrink-0 rounded-lg border border-ivory-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-dashed border-ivory-300 text-[10px] text-ink-400">
                            {idx + 1}
                          </div>
                        )}
                        <input
                          value={pImages[idx]}
                          onChange={(e) => updateImageSlot(idx, e.target.value)}
                          placeholder="/images/products/..."
                          className="h-8 min-w-0 flex-1 rounded-lg border border-ivory-300 bg-ivory-50 px-2 text-xs dark:border-ink-700 dark:bg-[#292320]"
                        />
                        <label className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-ivory-200 px-2 text-[11px] font-bold hover:bg-ivory-300 dark:bg-[#292320]">
                          <Upload className="h-3 w-3" />
                          {uploadingSlot === idx ? "..." : "Up"}
                          <input
                            type="file"
                            disabled={uploadingSlot !== null}
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => handleSlotImageUpload(idx, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  )
                )}
              </div>
              <input
                required
                value={pImage}
                onChange={(e) => {
                  const val = e.target.value;
                  setPImage(val);
                  const parts = val.split(",").map((s) => s.trim());
                  setPImages([
                    parts[0] || "",
                    parts[1] || "",
                    parts[2] || "",
                    parts[3] || "",
                  ]);
                }}
                placeholder="Comma-separated image URLs synced from 4 slots above"
                className="h-9 w-full rounded-xl border border-ivory-300 bg-white px-3 text-xs dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>

            <input
              required
              value={pShortDesc}
              onChange={(e) => setPShortDesc(e.target.value)}
              placeholder="Short 1-line summary"
              className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
            />

            <textarea
              rows={3}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              placeholder="Full product description"
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 p-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                value={pFabricDetails}
                onChange={(e) => setPFabricDetails(e.target.value)}
                placeholder="Fabric specs / GSM / weave details"
                className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
              />
              <input
                value={pCareInstructions}
                onChange={(e) => setPCareInstructions(e.target.value)}
                placeholder="Care instructions (e.g. Cold wash)"
                className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-semibold">
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={pFeatured} onChange={(e) => setPFeatured(e.target.checked)} />
                Featured
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={pNew} onChange={(e) => setPNew(e.target.checked)} />
                New Arrival
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={pBest} onChange={(e) => setPBest(e.target.checked)} />
                Best Seller
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={pActive} onChange={(e) => setPActive(e.target.checked)} />
                Active
              </label>
            </div>

            <button
              type="submit"
              disabled={savingProduct}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-maroon-600 text-sm font-bold text-white hover:bg-maroon-700"
            >
              <Plus className="h-4 w-4" />
              {savingProduct
                ? "Saving..."
                : editingId
                  ? "Update Product"
                  : "Create Product"}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {data.products.some((p) => p.isActive && p.stock <= 10) && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
                <p className="font-bold">Low Stock Alert (≤ 10 ready):</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {data.products
                    .filter((p) => p.isActive && p.stock <= 10)
                    .map((p) => (
                      <button
                        key={`low-${p.id}`}
                        type="button"
                        onClick={() => startEditProduct(p)}
                        className="rounded-lg border border-amber-400 bg-white px-2.5 py-1 font-semibold hover:bg-amber-100"
                      >
                        {p.sku} ({p.stock} left) — Restock
                      </button>
                    ))}
                </div>
              </div>
            )}

            {data.products.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-ink-500">{p.sku}</span>
                    {!p.isActive && (
                      <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                        Archived
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-ink-900 dark:text-ivory-100">{p.title}</p>
                  <p className="text-xs text-ink-500">
                    {p.categoryName} • {formatINR(p.price)} (MRP {formatINR(p.mrp)}) • Stock:{" "}
                    <strong>{p.stock}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditProduct(p)}
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-ivory-300 px-3 text-xs font-bold hover:bg-ivory-100 dark:border-ink-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  {p.isActive ? (
                    <button
                      type="button"
                      onClick={() => handleArchiveProduct(p.id)}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-red-200 px-3 text-xs font-bold text-red-700 hover:bg-red-50"
                    >
                      <Archive className="h-3.5 w-3.5" /> Archive
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleHardDeleteProduct(p.id, p.title)}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-red-300 bg-red-50 px-3 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Forever
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS */}
      {tab === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-white p-3.5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <div className="flex flex-wrap gap-1.5">
              {(["all", "pending", "confirmed", "shipped", "delivered", "cancelled"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition ${
                      orderFilter === st
                        ? "bg-maroon-600 text-white"
                        : "bg-ivory-100 text-ink-700 hover:bg-ivory-200 dark:bg-[#292320] dark:text-ivory-200"
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
            <input
              type="search"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search order no., name, phone..."
              className="h-9 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-xs sm:w-64 dark:border-ink-700 dark:bg-[#292320]"
            />
          </div>

          {data.orders
            .filter((o) => {
              if (orderFilter !== "all" && o.orderStatus !== orderFilter) return false;
              const q = orderSearch.trim().toLowerCase();
              if (q) {
                const hay = `${o.orderNumber} ${o.customerName} ${o.customerPhone} ${o.shippingAddress.city}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            })
            .map((order) => (
              <AdminOrderRow
                key={order.id}
                order={order}
                onSave={handleUpdateOrder}
              />
            ))}
        </div>
      )}

      {/* TAB 3: COUPONS */}
      {tab === "coupons" && (
        <div className="grid gap-6 md:grid-cols-2">
          <form
            onSubmit={handleCreateCoupon}
            className="space-y-3 rounded-3xl border border-ivory-300 bg-white p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold">
                {editingCouponId ? "Edit Coupon" : "Add Coupon"}
              </h2>
              {editingCouponId && (
                <button
                  type="button"
                  onClick={resetCouponForm}
                  className="text-xs font-bold text-maroon-600 hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <input
              required
              value={cCode}
              onChange={(e) => setCCode(e.target.value.toUpperCase())}
              placeholder="Coupon Code (e.g. EID15)"
              className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm uppercase dark:border-ink-700 dark:bg-[#292320]"
            />
            <input
              required
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
              placeholder="Description"
              className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-sm dark:border-ink-700 dark:bg-[#292320]"
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <select
                value={cType}
                onChange={(e) =>
                  setCType(e.target.value as "percentage" | "flat")
                }
                className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              >
                <option value="percentage">% Off</option>
                <option value="flat">Flat ₹</option>
              </select>
              <input
                type="number"
                value={cVal}
                onChange={(e) => setCVal(e.target.value)}
                placeholder="Value"
                className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
              <input
                type="number"
                value={cMin}
                onChange={(e) => setCMin(e.target.value)}
                placeholder="Min Order"
                className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
              <input
                type="number"
                value={cMaxDiscount}
                onChange={(e) => setCMaxDiscount(e.target.value)}
                placeholder="Max Cap ₹"
                disabled={cType === "flat"}
                className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm disabled:opacity-50 dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={cActive}
                onChange={(e) => setCActive(e.target.checked)}
              />
              Coupon Active on Storefront
            </label>
            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-maroon-600 text-sm font-bold text-white"
            >
              <Tag className="h-4 w-4" />{" "}
              {editingCouponId ? "Update Coupon" : "Save Coupon"}
            </button>
          </form>

          <div className="space-y-3">
            {data.coupons.map((cpn) => (
              <div
                key={cpn.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-base font-bold text-maroon-700 dark:text-gold-300">
                      {cpn.code}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        cpn.isActive
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {cpn.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="text-xs text-ink-600 dark:text-ink-300">
                    {cpn.description} (Min: {formatINR(cpn.minOrderAmount)}
                    {cpn.maxDiscount ? `, Max Cap: ${formatINR(cpn.maxDiscount)}` : ""})
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleCouponActive(cpn)}
                    title={cpn.isActive ? "Pause Coupon" : "Activate Coupon"}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-ivory-300 px-2.5 text-xs font-bold hover:bg-ivory-100 dark:border-ink-700"
                  >
                    {cpn.isActive ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5 text-amber-600" /> Pause
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5 text-emerald-600" /> Activate
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditCoupon(cpn)}
                    aria-label={`Edit coupon ${cpn.code}`}
                    className="rounded-lg border border-ivory-300 p-2 hover:bg-ivory-100 dark:border-ink-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCoupon(cpn.id)}
                    aria-label={`Delete coupon ${cpn.code}`}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3B: BANNERS */}
      {tab === "banners" && (
        <div className="grid gap-6 md:grid-cols-2">
          <form
            onSubmit={handleCreateBanner}
            className="space-y-3 rounded-3xl border border-ivory-300 bg-white p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold">
                {editingBannerId ? "Edit Promotional Banner" : "Add Promotional Banner"}
              </h2>
              {editingBannerId && (
                <button
                  type="button"
                  onClick={resetBannerForm}
                  className="text-xs font-bold text-maroon-600 hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <input
              required
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              placeholder="Banner Title"
              className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
            />
            <input
              value={bSubtitle}
              onChange={(e) => setBSubtitle(e.target.value)}
              placeholder="Subtitle"
              className="h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
            />
            <div className="flex gap-2">
              <input
                value={bImageUrl}
                onChange={(e) => setBImageUrl(e.target.value)}
                placeholder="Banner Image URL (e.g. /images/hero-banner.jpg)"
                className="h-10 flex-1 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
              />
              <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-ivory-200 px-3 text-xs font-bold hover:bg-ivory-300 dark:bg-[#292320]">
                <Upload className="h-3.5 w-3.5" />
                {uploadingBannerImg ? "Uploading..." : "Upload"}
                <input
                  type="file"
                  disabled={uploadingBannerImg}
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleBannerImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                value={bCtaText}
                onChange={(e) => setBCtaText(e.target.value)}
                placeholder="CTA Text"
                className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
              <input
                value={bCtaLink}
                onChange={(e) => setBCtaLink(e.target.value)}
                placeholder="/shop"
                className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
              <select
                value={bPlacement}
                onChange={(e) =>
                  setBPlacement(e.target.value as Banner["placement"])
                }
                className="h-10 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              >
                <option value="hero">Hero</option>
                <option value="festival">Festival</option>
                <option value="mid-page">Mid-Page</option>
              </select>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={bActive}
                onChange={(e) => setBActive(e.target.checked)}
              />
              Banner Active on Home Page
            </label>
            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-maroon-600 text-sm font-bold text-white"
            >
              <ImageIcon className="h-4 w-4" />{" "}
              {editingBannerId ? "Update Banner" : "Save Banner"}
            </button>
          </form>

          <div className="space-y-3">
            {data.banners.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-ivory-200 px-2 py-0.5 text-[10px] font-bold uppercase text-maroon-700">
                      {b.placement}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        b.isActive
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {b.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="mt-1 font-bold text-ink-900 dark:text-ivory-100">
                    {b.title}
                  </p>
                  <p className="text-xs text-ink-500">{b.subtitle}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleBannerActive(b)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-ivory-300 px-2.5 text-xs font-bold hover:bg-ivory-100 dark:border-ink-700"
                  >
                    {b.isActive ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5 text-amber-600" /> Pause
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5 text-emerald-600" /> Activate
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditBanner(b)}
                    aria-label={`Edit banner ${b.title}`}
                    className="rounded-lg border border-ivory-300 p-2 hover:bg-ivory-100 dark:border-ink-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBanner(b.id)}
                    aria-label={`Delete banner ${b.title}`}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SETTINGS */}
      {tab === "settings" && settingsForm && (
        <div className="space-y-6">
          {data.integrations && (
            <div className="rounded-3xl border border-ivory-300 bg-white p-5 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-lg font-bold text-ink-900 dark:text-ivory-50">
                    Live Integration Readiness
                  </h2>
                  <p className="text-xs text-ink-500 dark:text-ink-300">
                    Server environment &amp; third-party service configuration status (non-secret readiness check).
                  </p>
                </div>
                <span className="rounded-full bg-ivory-100 px-3 py-1 text-xs font-bold text-ink-700 dark:bg-[#292320] dark:text-ivory-200">
                  Storage:{" "}
                  {data.integrations.storageProvider === "cloudinary"
                    ? "Cloudinary CDN"
                    : data.integrations.storageProvider === "supabase-storage"
                      ? "Supabase Storage"
                      : "Local Filesystem"}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  {
                    label: "Supabase DB",
                    ok: data.integrations.supabaseConfigured && data.integrations.serviceRoleConfigured,
                    detail: data.integrations.supabaseConfigured
                      ? data.integrations.serviceRoleConfigured
                        ? "Connected + Service Role"
                        : "Missing Service Role Key"
                      : "Local Fallback Mode",
                  },
                  {
                    label: "Cloudinary CDN",
                    ok: data.integrations.cloudinaryConfigured,
                    detail: data.integrations.cloudinaryConfigured
                      ? "Ready for Product & Review Photos"
                      : "Using Supabase/Local Storage",
                  },
                  {
                    label: "Razorpay Payments",
                    ok: data.integrations.razorpayConfigured,
                    detail: data.integrations.razorpayConfigured
                      ? data.integrations.razorpayWebhookConfigured
                        ? "Live/Test Keys + Webhook"
                        : "Keys Set (Webhook Optional)"
                      : "Simulated Test Mode",
                  },
                  {
                    label: "Resend Email",
                    ok: data.integrations.resendEmailConfigured,
                    detail: data.integrations.resendEmailConfigured
                      ? "Order & Shipping Emails Active"
                      : "Not Set (Logs Only)",
                  },
                  {
                    label: "Session Security",
                    ok: data.integrations.sessionSecretConfigured,
                    detail: data.integrations.sessionSecretConfigured
                      ? "SESSION_SECRET Configured"
                      : "Using Derived Fallback Secret",
                  },
                  {
                    label: "Google Analytics 4",
                    ok: data.integrations.ga4Configured,
                    detail: data.integrations.ga4Configured ? "Tracking Active" : "Not Set",
                  },
                  {
                    label: "Meta Pixel",
                    ok: data.integrations.metaPixelConfigured,
                    detail: data.integrations.metaPixelConfigured ? "Pixel Active" : "Not Set",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-2xl border p-3 ${
                      item.ok
                        ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/40 dark:bg-emerald-950/20"
                        : "border-amber-200 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink-900 dark:text-ivory-100">
                        {item.label}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.ok
                            ? "bg-emerald-700 text-white"
                            : "bg-amber-600 text-white"
                        }`}
                      >
                        {item.ok ? "Ready" : "Check"}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-ink-600 dark:text-ink-300">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

        <form
          onSubmit={handleSaveSettings}
          className="grid gap-6 rounded-3xl border border-ivory-300 bg-white p-6 shadow-card md:grid-cols-2 dark:border-ink-700/60 dark:bg-[#201B18]"
        >
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold">Shipping &amp; Tanda COD Rules</h2>
            <div>
              <label className="text-xs font-bold">Free Shipping Threshold (₹)</label>
              <input
                type="number"
                value={settingsForm.freeShippingThreshold}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    freeShippingThreshold: Number(e.target.value),
                  })
                }
                className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold">Standard Shipping Fee (₹)</label>
                <input
                  type="number"
                  value={settingsForm.standardShippingFee}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      standardShippingFee: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
              <div>
                <label className="text-xs font-bold">COD Handling Fee (₹)</label>
                <input
                  type="number"
                  value={settingsForm.codFee}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      codFee: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={settingsForm.codEnabled}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, codEnabled: e.target.checked })
                }
              />
              Enable Cash on Delivery (COD) for Tanda Area PINs
            </label>
            <div>
              <label className="text-xs font-bold">COD Allowed PIN Codes (comma-separated)</label>
              <textarea
                rows={2}
                value={codPinsText}
                onChange={(e) => setCodPinsText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-ivory-300 bg-ivory-50 p-3 font-mono text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold">Homepage Banners &amp; Announcement</h2>
            <div>
              <label className="text-xs font-bold">Top Announcement Bar Text</label>
              <input
                value={settingsForm.announcementText}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, announcementText: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>
            <div>
              <label className="text-xs font-bold">Hero Headline</label>
              <input
                value={settingsForm.heroTitle}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, heroTitle: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>
            <div>
              <label className="text-xs font-bold">Hero Subtitle</label>
              <input
                value={settingsForm.heroSubtitle}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold">Offer Banner Title</label>
                <input
                  value={settingsForm.promoBannerTitle}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, promoBannerTitle: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
              <div>
                <label className="text-xs font-bold">Offer Promo Code</label>
                <input
                  value={settingsForm.promoBannerCode}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      promoBannerCode: e.target.value.toUpperCase(),
                    })
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 font-mono text-base uppercase sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold">Offer Banner Subtitle</label>
              <input
                value={settingsForm.promoBannerSubtitle}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, promoBannerSubtitle: e.target.value })
                }
                className="mt-1 h-10 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={settingsForm.promoBannerActive}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    promoBannerActive: e.target.checked,
                  })
                }
              />
              Show Promo Offer Banner on Home Page
            </label>
            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-maroon-600 text-sm font-bold text-white"
            >
              <Save className="h-4 w-4" /> Save Settings
            </button>
          </div>
        </form>
        </div>
      )}

      {/* TAB 5: CUSTOMER QUERIES */}
      {tab === "queries" && (
        <div className="space-y-3">
          {data.queries.map((q) => (
            <div
              key={q.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
            >
              <div>
                <p className="font-bold text-ink-900 dark:text-ivory-100">
                  {q.subject} <span className="text-xs font-normal text-ink-500">({q.department})</span>
                </p>
                <p className="mt-1 text-sm text-ink-700 dark:text-ink-300">{q.message}</p>
                <p className="mt-1 text-xs text-ink-500">
                  From: {q.name} • +91 {q.phone} {q.email ? `• ${q.email}` : ""}
                </p>
              </div>
              <select
                value={q.status}
                onChange={(e) =>
                  handleQueryStatus(q.id, e.target.value as ContactQuery["status"])
                }
                className="h-9 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-xs font-bold dark:border-ink-700 dark:bg-[#292320]"
              >
                <option value="new">New</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          ))}

          {/* Newsletter & WhatsApp Alert Subscribers */}
          <div className="mt-6 rounded-2xl border border-ivory-300 bg-white p-5 shadow-card space-y-3 dark:border-ink-700/60 dark:bg-[#201B18]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-bold">
                  Newsletter &amp; WhatsApp Subscribers ({data.newsletter?.length || 0})
                </h3>
                <p className="text-xs text-ink-500">
                  Customers signed up from footer for new cotton arrivals &amp; festive deals.
                </p>
              </div>
              <a
                href="/api/admin/newsletter?format=csv"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-xs font-bold hover:bg-ivory-200 dark:border-ink-700 dark:bg-[#292320]"
              >
                <Download className="h-3.5 w-3.5 text-maroon-600" /> Export Subscribers CSV
              </a>
            </div>
            {(!data.newsletter || data.newsletter.length === 0) ? (
              <p className="text-xs text-ink-500">No subscribers recorded yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {data.newsletter.map((sub) => (
                  <span
                    key={sub}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ivory-300 bg-ivory-50 px-3 py-1 text-xs font-medium dark:border-ink-700 dark:bg-[#292320]"
                  >
                    {sub}
                    <button
                      type="button"
                      onClick={() => handleRemoveSubscriber(sub)}
                      aria-label={`Remove ${sub}`}
                      className="text-ink-400 hover:text-red-600"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: VERIFIED REVIEWS */}
      {tab === "reviews" && (
        <div className="space-y-3">
          {(!data.reviews || data.reviews.length === 0) ? (
            <div className="rounded-3xl border border-ivory-300 bg-white p-8 text-center text-sm text-ink-500 shadow-card dark:border-ink-700/60 dark:bg-[#201B18] dark:text-ink-300">
              No verified buyer reviews submitted yet. Customers can submit reviews directly on any product page using their Order Number and phone.
            </div>
          ) : (
            data.reviews.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]"
              >
                <div className="max-w-2xl space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-ink-900 dark:text-ivory-50">
                      {r.title}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-gold-500/20 px-2 py-0.5 text-xs font-bold text-gold-600 dark:text-gold-300">
                      <Star className="h-3 w-3 fill-current" /> {r.rating}/5
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        r.isApproved
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {r.isApproved
                        ? "Published"
                        : r.photos && r.photos.length > 0
                          ? "Pending Photo Review"
                          : "Hidden"}
                    </span>
                  </div>
                  <p className="text-sm text-ink-700 dark:text-ink-200">{r.comment}</p>
                  {r.photos && r.photos.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {r.photos.map((photo, idx) => (
                        <a
                          key={`${r.id}-ph-${idx}`}
                          href={photo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="overflow-hidden rounded-xl border border-ivory-300 hover:border-maroon-500"
                        >
                          <img
                            src={photo}
                            alt={`Customer upload ${idx + 1} for ${r.orderNumber}`}
                            className="h-16 w-16 object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-ink-500 dark:text-ink-300">
                    By {r.reviewerName} • Order{" "}
                    <span className="font-mono font-semibold">{r.orderNumber}</span> • Product{" "}
                    <span className="font-mono">{r.productId}</span> •{" "}
                    {new Date(r.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleModerateReview(r.id, !r.isApproved)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold ${
                      r.isApproved
                        ? "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        : "bg-emerald-700 text-white hover:bg-emerald-800"
                    }`}
                  >
                    {r.isApproved ? (
                      <>
                        <XCircle className="h-3.5 w-3.5" /> Hide
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteReview(r.id)}
                    aria-label="Delete review"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-ivory-300 text-red-600 hover:bg-red-50 dark:border-ink-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 8: WHOLESALE / BULK INQUIRIES (8-50 Mtr) */}
      {tab === "wholesale" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ivory-300 bg-white p-4 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
            <div>
              <h2 className="inline-flex items-center gap-2 font-serif text-xl font-bold">
                <Building2 className="h-5 w-5 text-maroon-600" /> Wholesale Inquiries (Min 8 Mtr MOQ)
              </h2>
              <p className="text-xs text-ink-500">
                Review metre estimates, set final bulk quoted totals, and update dispatch status.
              </p>
            </div>
            <a
              href="/api/admin/wholesale?format=csv"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ivory-300 bg-ivory-50 px-4 text-xs font-bold hover:bg-ivory-200 dark:border-ink-700 dark:bg-[#292320]"
            >
              <Download className="h-4 w-4 text-maroon-600" /> Export Wholesale CSV
            </a>
          </div>

          {(!data.wholesaleInquiries || data.wholesaleInquiries.length === 0) ? (
            <div className="rounded-3xl border border-ivory-300 bg-white p-8 text-center text-sm text-ink-500 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
              No wholesale inquiries submitted yet.
            </div>
          ) : (
            data.wholesaleInquiries.map((inq) => (
              <AdminWholesaleRow
                key={inq.id}
                inquiry={inq}
                onSave={handleSaveWholesale}
                onDelete={handleDeleteWholesale}
              />
            ))
          )}
        </div>
      )}

      {/* TAB: RETURNS & EXCHANGES */}
      {tab === "returns" && (
        <div className="space-y-3">
          {(!data.returnRequests || data.returnRequests.length === 0) ? (
            <div className="rounded-3xl border border-ivory-300 bg-white p-8 text-center text-sm text-ink-500 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
              No return or exchange requests yet. Customers with delivered orders can submit one on `/orders`.
            </div>
          ) : (
            data.returnRequests.map((reqItem) => (
              <AdminReturnRow
                key={reqItem.id}
                reqItem={reqItem}
                onSave={handleSaveReturn}
                onDelete={handleDeleteReturn}
              />
            ))
          )}
        </div>
      )}

      {/* TAB: PRODUCT Q&A & RESTOCK ALERTS */}
      {tab === "qa-alerts" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <h2 className="inline-flex items-center gap-2 font-serif text-xl font-bold">
              <HelpCircle className="h-5 w-5 text-maroon-600" /> Customer Fabric Questions
            </h2>
            {(!data.productQuestions || data.productQuestions.length === 0) ? (
              <div className="rounded-2xl border border-ivory-300 bg-white p-6 text-sm text-ink-500 dark:border-ink-700/60 dark:bg-[#201B18]">
                No fabric questions submitted yet.
              </div>
            ) : (
              data.productQuestions.map((q) => (
                <AdminQuestionRow
                  key={q.id}
                  question={q}
                  onSave={handleAnswerQuestion}
                  onDelete={handleDeleteQuestion}
                />
              ))
            )}
          </div>

          <div className="space-y-3 lg:col-span-5">
            <h2 className="inline-flex items-center gap-2 font-serif text-xl font-bold">
              <Bell className="h-5 w-5 text-amber-600" /> Back-in-Stock Alerts
            </h2>
            {(!data.stockNotifications || data.stockNotifications.length === 0) ? (
              <div className="rounded-2xl border border-ivory-300 bg-white p-6 text-sm text-ink-500 dark:border-ink-700/60 dark:bg-[#201B18]">
                No restock alert sign-ups right now.
              </div>
            ) : (
              data.stockNotifications.map((n) => (
                <div
                  key={n.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ivory-300 bg-white p-4 shadow-card text-xs dark:border-ink-700/60 dark:bg-[#201B18]"
                >
                  <div>
                    <p className="font-bold text-ink-900 dark:text-ivory-100">
                      {n.productTitle} {n.color ? `(${n.color})` : ""}
                    </p>
                    <p className="font-mono text-maroon-700 dark:text-gold-300">
                      Contact: {n.contact}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateStockAlert(
                          n.id,
                          n.status === "waiting" ? "notified" : "waiting"
                        )
                      }
                      className={`h-8 rounded-lg px-2.5 font-bold ${
                        n.status === "notified"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-maroon-600 text-white"
                      }`}
                    >
                      {n.status === "notified" ? "Notified ✓" : "Mark Notified"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStockAlert(n.id)}
                      aria-label="Delete stock alert"
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AdminWholesaleRow({
  inquiry,
  onSave,
  onDelete,
}: {
  inquiry: WholesaleInquiry;
  onSave: (
    id: string,
    status: WholesaleInquiryStatus,
    quotedTotal: string,
    adminNotes: string
  ) => void;
  onDelete: (id: string) => void;
}) {
  const [status, setStatus] = useState<WholesaleInquiryStatus>(inquiry.status);
  const [quotedTotal, setQuotedTotal] = useState(
    inquiry.quotedTotal ? String(inquiry.quotedTotal) : ""
  );
  const [adminNotes, setAdminNotes] = useState(inquiry.adminNotes || "");

  return (
    <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card space-y-3 dark:border-ink-700/60 dark:bg-[#201B18]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono font-bold text-maroon-700 dark:text-gold-300">
            {inquiry.inquiryNumber} • {inquiry.businessName}
          </p>
          <p className="text-xs text-ink-600 dark:text-ink-300">
            {inquiry.contactName} (+91 {inquiry.phone}) • {inquiry.city}, {inquiry.state} ({inquiry.pincode})
            {inquiry.gstin ? ` • GSTIN: ${inquiry.gstin}` : ""}
          </p>
          <p className="mt-1 text-xs font-semibold">
            {inquiry.totalMeters} Mtr Total • Est. {formatINR(inquiry.estimatedTotal)} •{" "}
            {inquiry.transportPreference}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="number"
            min={0}
            value={quotedTotal}
            onChange={(e) => setQuotedTotal(e.target.value)}
            placeholder="Quoted Total (₹)"
            className="h-9 w-36 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-xs dark:border-ink-700 dark:bg-[#292320]"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as WholesaleInquiryStatus)}
            className="h-9 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-xs font-bold capitalize dark:border-ink-700 dark:bg-[#292320]"
          >
            {["new", "quoted", "confirmed", "dispatched", "closed"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onSave(inquiry.id, status, quotedTotal, adminNotes)}
            className="h-9 rounded-xl bg-maroon-600 px-3.5 text-xs font-bold text-white hover:bg-maroon-700"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => onDelete(inquiry.id)}
            aria-label="Delete wholesale inquiry"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-ivory-300 text-red-600 hover:bg-red-50 dark:border-ink-700"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <ul className="grid gap-1 text-xs text-ink-700 dark:text-ink-300 sm:grid-cols-2">
        {inquiry.items.map((item, idx) => (
          <li key={idx}>
            • {item.title} ({item.colorMix}) — <strong>{item.meters} Mtr</strong> @{" "}
            {formatINR(item.unitRatePerMeter)}/m ({formatINR(item.lineTotal)})
          </li>
        ))}
      </ul>

      {inquiry.notes && (
        <p className="text-xs text-ink-500">
          <strong>Buyer Note:</strong> {inquiry.notes}
        </p>
      )}

      <input
        value={adminNotes}
        onChange={(e) => setAdminNotes(e.target.value)}
        placeholder="Admin reply / bilty / rate note shown on buyer quote tracker..."
        className="h-9 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-xs dark:border-ink-700 dark:bg-[#292320]"
      />
    </div>
  );
}

function AdminOrderRow({
  order,
  onSave,
}: {
  order: Order;
  onSave: (id: string, status: OrderStatus, tracking: string, trackingUrl: string) => void;
}) {
  const [status, setStatus] = useState<OrderStatus>(order.orderStatus);
  const [tracking, setTracking] = useState(order.trackingNumber || "");
  const [trackingUrl, setTrackingUrl] = useState(order.trackingUrl || "");
  const [showSlip, setShowSlip] = useState(false);

  return (
    <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card space-y-3 dark:border-ink-700/60 dark:bg-[#201B18]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 font-mono font-bold text-maroon-700 dark:text-gold-300">
            <Package className="h-4 w-4" />
            {order.orderNumber}
          </p>
          <p className="text-xs text-ink-600 dark:text-ink-300">
            {order.customerName} (+91 {order.customerPhone}) • {order.shippingAddress.city} ({order.shippingAddress.pincode}) •{" "}
            <strong>{formatINR(order.total)}</strong> ({order.paymentMethod.toUpperCase()} / {order.paymentStatus})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={buildCustomerWhatsAppDispatchUrl({
              ...order,
              orderStatus: status,
              trackingNumber: tracking,
              trackingUrl: trackingUrl || inferCourierTrackingUrl(tracking),
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp Dispatch
          </a>
          <button
            type="button"
            onClick={() => setShowSlip((v) => !v)}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-ivory-300 px-3 text-xs font-bold hover:bg-ivory-100 dark:border-ink-700"
          >
            <Printer className="h-3.5 w-3.5 text-maroon-600" />
            {showSlip ? "Hide Slip" : "Packing Slip"}
          </button>
          <input
            value={tracking}
            onChange={(e) => {
              const nextVal = e.target.value;
              setTracking(nextVal);
              const autoUrl = inferCourierTrackingUrl(nextVal);
              if (autoUrl && (!trackingUrl || trackingUrl === inferCourierTrackingUrl(tracking))) {
                setTrackingUrl(autoUrl);
              }
            }}
            placeholder="Tracking ID (DLV / BD / DTDC)"
            className="h-9 w-full sm:w-44 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs font-mono dark:border-ink-700 dark:bg-[#292320]"
          />
          <input
            value={trackingUrl}
            onChange={(e) => setTrackingUrl(e.target.value)}
            placeholder="Courier URL (auto-filled for AWB)"
            className="h-9 w-full sm:w-48 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs dark:border-ink-700 dark:bg-[#292320]"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatus)}
            className="h-9 w-full sm:w-auto rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-base sm:text-xs font-bold capitalize dark:border-ink-700 dark:bg-[#292320]"
          >
            {["pending", "confirmed", "shipped", "delivered", "cancelled", "refunded"].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>
          <button
            type="button"
            onClick={() => onSave(order.id, status, tracking, trackingUrl)}
            className="h-9 rounded-xl bg-maroon-600 px-3.5 text-xs font-bold text-white hover:bg-maroon-700"
          >
            Save
          </button>
        </div>
      </div>

      {showSlip && (
        <div className="rounded-xl border border-ivory-200 bg-ivory-50 p-3.5 text-xs space-y-2 dark:border-ink-700 dark:bg-[#292320]">
          <div className="flex items-center justify-between">
            <p className="font-bold text-ink-900 dark:text-ivory-100">
              Ship To: {order.shippingAddress.fullName}, {order.shippingAddress.line1},{" "}
              {order.shippingAddress.city}, {order.shippingAddress.state} —{" "}
              {order.shippingAddress.pincode}
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-ink-900 px-2.5 py-1 text-[11px] font-bold text-white print:hidden"
            >
              Print
            </button>
          </div>
          <ul className="space-y-1 text-ink-700 dark:text-ink-200">
            {order.items.map((item, idx) => (
              <li key={idx}>
                • {item.sku} — {item.title} ({item.color}, {item.size}) × {item.quantity}
                {item.customNote ? ` [Tailoring Note: ${item.customNote}]` : ""}
              </li>
            ))}
          </ul>
          {order.notes && (
            <p className="text-maroon-700 dark:text-gold-300">
              <strong>Order Delivery Note:</strong> {order.notes}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function AdminReturnRow({
  reqItem,
  onSave,
  onDelete,
}: {
  reqItem: ReturnRequest;
  onSave: (id: string, status: ReturnRequestStatus, adminNotes: string) => void;
  onDelete: (id: string) => void;
}) {
  const [status, setStatus] = useState<ReturnRequestStatus>(reqItem.status);
  const [adminNotes, setAdminNotes] = useState(reqItem.adminNotes || "");

  return (
    <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card space-y-2.5 dark:border-ink-700/60 dark:bg-[#201B18]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-bold text-maroon-700 dark:text-gold-300">
              {reqItem.requestNumber}
            </span>
            <span className="rounded-full bg-ivory-200 px-2 py-0.5 text-[10px] font-bold uppercase text-ink-800">
              {reqItem.action}
            </span>
            <span className="text-xs font-semibold text-ink-600 dark:text-ink-300">
              Order {reqItem.orderNumber}
            </span>
          </div>
          <p className="mt-1 text-xs font-bold">
            {reqItem.customerName} (+91 {reqItem.customerPhone}) — {reqItem.reason}
          </p>
          <p className="mt-0.5 text-xs text-ink-600 dark:text-ink-300">
            {reqItem.details}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ReturnRequestStatus)}
            className="h-9 rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-xs font-bold capitalize dark:border-ink-700 dark:bg-[#292320]"
          >
            {["requested", "approved", "pickup-scheduled", "completed", "rejected"].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>
          <button
            type="button"
            onClick={() => onSave(reqItem.id, status, adminNotes)}
            className="h-9 rounded-xl bg-maroon-600 px-3 text-xs font-bold text-white hover:bg-maroon-700"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => onDelete(reqItem.id)}
            aria-label="Delete return request"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-ivory-300 text-red-600 hover:bg-red-50 dark:border-ink-700"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      <input
        value={adminNotes}
        onChange={(e) => setAdminNotes(e.target.value)}
        placeholder="Pickup courier / refund ref / exchange note..."
        className="h-9 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 text-xs dark:border-ink-700 dark:bg-[#292320]"
      />
    </div>
  );
}

function AdminQuestionRow({
  question,
  onSave,
  onDelete,
}: {
  question: ProductQuestion;
  onSave: (id: string, answer: string, isApproved: boolean) => void;
  onDelete: (id: string) => void;
}) {
  const [answer, setAnswer] = useState(question.answer || "");
  const [approved, setApproved] = useState(question.isApproved);

  return (
    <div className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-card space-y-2.5 text-xs dark:border-ink-700/60 dark:bg-[#201B18]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold text-ink-900 dark:text-ivory-100">
            Q: {question.question}
          </p>
          <p className="text-[11px] text-ink-500">
            By {question.askerName}
            {question.askerPhone ? ` (+91 ${question.askerPhone})` : ""} • Product{" "}
            <span className="font-mono">{question.productId}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onDelete(question.id)}
          aria-label="Delete question"
          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <textarea
        rows={2}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        placeholder="Write official Tanda showroom reply..."
        className="w-full rounded-xl border border-ivory-300 bg-ivory-50 p-2.5 text-xs dark:border-ink-700 dark:bg-[#292320]"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-1.5 font-semibold">
          <input
            type="checkbox"
            checked={approved}
            onChange={(e) => setApproved(e.target.checked)}
          />
          Publish on Product Page
        </label>
        <button
          type="button"
          onClick={() => onSave(question.id, answer, approved)}
          className="h-8 rounded-lg bg-maroon-600 px-3 font-bold text-white hover:bg-maroon-700"
        >
          Save Answer
        </button>
      </div>
    </div>
  );
}
