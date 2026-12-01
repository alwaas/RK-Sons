import type { StoreSettings } from "@/types/store";

export const STORE_INFO = {
  brandName: "R K & Sons",
  brandNameHi: "आर के एंड संस",
  tagline: "Pure Fabrics & Trusted Ethnic Wear — Tanda, Ambedkar Nagar",
  address: "Chintaura Mubarakpur Road, Tanda, Ambedkar Nagar, U.P.",
  pincode: "224190",
  city: "Tanda",
  district: "Ambedkar Nagar",
  state: "Uttar Pradesh",
  phoneMen: "8887545425",
  phoneWomen: "7860711856",
  whatsappPrimary: "918887545425",
  whatsappWomen: "917860711856",
  email: "support@rkandsons.in",
  hours: "Monday – Sunday: 9:30 AM – 8:30 PM",
} as const;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  brandName: STORE_INFO.brandName,
  tagline: STORE_INFO.tagline,
  address: STORE_INFO.address,
  city: STORE_INFO.city,
  state: STORE_INFO.state,
  pincode: STORE_INFO.pincode,
  whatsappPrimary: STORE_INFO.whatsappPrimary,
  whatsappWomen: STORE_INFO.whatsappWomen,
  phoneMen: STORE_INFO.phoneMen,
  phoneWomen: STORE_INFO.phoneWomen,
  freeShippingThreshold: 999,
  standardShippingFee: 70,
  codEnabled: true,
  codAllowedPincodes: [
    "224190", // Tanda SO
    "224122", // Akbarpur
    "224143", // Hanswar / Tanda area
    "224145", // Baskhari
    "224155", // Jalalpur
    "224161", // Katehari
    "224186", // Ramnagar
    "224227", // Mubarakpur / Tanda belt
  ],
  codFee: 0,
  announcementText:
    "Free Pan-India Shipping above ₹999 • COD available in Tanda (224190) • WhatsApp: 8887545425",
  heroBadge: "Tanda, Ambedkar Nagar • Pan-India Delivery",
  heroTitle: "Timeless Indian Fabrics & Everyday Elegance",
  heroSubtitle:
    "Pure cotton & rayon unstitched suits, crisp men's shirts, kurta-pajama sets, formal trouser cloth & breathable cotton bedsheets — direct from R K & Sons.",
  heroCtaText: "Shop Collection",
  heroCtaLink: "/shop",
  promoBannerTitle: "Festive & Family Shopping Offer — Flat 10% Off",
  promoBannerSubtitle:
    "Apply code RKS10 on orders above ₹1,499 across Men's Wear, Unstitched Suits & Bedsheets.",
  promoBannerCode: "RKS10",
  promoBannerActive: true,
};

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export const CATEGORY_NAV = [
  { label: "All Products", href: "/shop", dept: "all" },
  { label: "Men's Pants", href: "/mens-pants", dept: "men" },
  { label: "Men's Shirts", href: "/mens-cotton-shirts", dept: "men" },
  { label: "Kurta Pajama", href: "/mens-kurta-pajama", dept: "men" },
  { label: "Cotton Suits", href: "/unstitched-cotton-suit-material", dept: "women" },
  { label: "Rayon Suits", href: "/unstitched-rayon-suit-material", dept: "women" },
  { label: "Bedsheets", href: "/bedsheets", dept: "home" },
  { label: "Home & More", href: "/home-furnishings", dept: "home" },
  { label: "Combos", href: "/combos", dept: "all" },
  { label: "Wholesale (8-50m)", href: "/wholesale", dept: "all" },
] as const;

export const SIZE_CHARTS: Record<
  string,
  { title: string; columns: string[]; rows: string[][] }
> = {
  "mens-shirt": {
    title: "Men's Shirt & Shirting Size Guide (Inches)",
    columns: ["Size", "Chest", "Shoulder", "Length", "Cloth Cut (If Unstitched)"],
    rows: [
      ["M (38)", "40\"", "17.5\"", "28.5\"", "2.25 Metres"],
      ["L (40)", "42\"", "18.2\"", "29.5\"", "2.25 Metres"],
      ["XL (42)", "44\"", "19.0\"", "30.5\"", "2.50 Metres"],
      ["XXL (44)", "46\"", "19.8\"", "31.5\"", "2.50 Metres"],
    ],
  },
  "mens-pant": {
    title: "Men's Trouser / Pant & Cloth Cut Guide",
    columns: ["Size / Cut", "Waist", "Hip", "Outseam Length", "Notes"],
    rows: [
      ["30", "30\"", "38\"", "41\"", "Standard slim/regular"],
      ["32", "32\"", "40\"", "41.5\"", "Standard slim/regular"],
      ["34", "34\"", "42\"", "42\"", "Comfort fit"],
      ["36", "36\"", "44\"", "42.5\"", "Comfort fit"],
      ["1.30m Cloth", "Up to 42\"", "Custom", "Custom", "Unstitched trouser cut"],
    ],
  },
  "mens-kurta": {
    title: "Men's Kurta-Pajama Size Guide (Inches)",
    columns: ["Size", "Chest", "Kurta Length", "Pajama Length", "Cloth Cut Option"],
    rows: [
      ["M (38)", "41\"", "40\"", "40\"", "4.50m Set"],
      ["L (40)", "43\"", "41\"", "41\"", "4.50m Set"],
      ["XL (42)", "45\"", "42\"", "42\"", "4.75m Set"],
      ["XXL (44)", "47\"", "43\"", "42.5\"", "5.00m Set"],
    ],
  },
  "unstitched-suit": {
    title: "Women's Unstitched 3-Piece Suit Fabric Cut",
    columns: ["Piece", "Standard Cut Length", "Width (Panna)", "Fits Up To"],
    rows: [
      ["Top (Kurti/Kameez)", "2.50 Metres", "42–44 Inches", "Up to 4XL / Full Sleeves"],
      ["Bottom (Salwar/Pant)", "2.50 Metres", "42–44 Inches", "Salwar, Palazzo, or Pant"],
      ["Dupatta", "2.25 Metres", "38–40 Inches", "Full Drape Length"],
    ],
  },
  bedsheet: {
    title: "Bedsheet & Pillow Cover Dimensions",
    columns: ["Size", "Bedsheet Dimensions", "Pillow Covers", "Mattress Fit"],
    rows: [
      ["Double Bed", "90\" × 100\" (228 × 254 cm)", "2 (18\" × 28\")", "Up to 8\" mattress"],
      ["King Size", "108\" × 108\" (274 × 274 cm)", "2 (18\" × 28\")", "Up to 10\" mattress"],
    ],
  },
};

