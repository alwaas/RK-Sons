import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from "@/data/seed";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import type {
  Banner,
  Category,
  ContactQuery,
  Coupon,
  Order,
  Product,
  ProductReview,
  ProductQuestion,
  ReturnRequest,
  StockNotification,
  StoreSettings,
  UserProfile,
  WholesaleInquiry,
} from "@/types/store";

export interface LocalStoreData {
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  banners: Banner[];
  orders: Order[];
  reviews: ProductReview[];
  wholesaleInquiries: WholesaleInquiry[];
  returnRequests?: ReturnRequest[];
  productQuestions?: ProductQuestion[];
  stockNotifications?: StockNotification[];
  settings: StoreSettings;
  queries: ContactQuery[];
  newsletter: string[];
  users: UserProfile[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

let memoryStore: LocalStoreData | null = null;

function createInitialStore(): LocalStoreData {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@rkandsons.in";
  const configuredAdminPass = process.env.ADMIN_PASSWORD?.trim();
  if (!configuredAdminPass && process.env.NODE_ENV === "production") {
    console.warn(
      "[R K & Sons Security] ADMIN_PASSWORD env var is unset; using fallback seed admin password for local store."
    );
  }
  const adminPass = configuredAdminPass || "RkSons@Tanda2026";
  const adminHash = bcrypt.hashSync(adminPass, 10);
  const demoUserHash = bcrypt.hashSync("Customer@123", 10);

  return {
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS,
    coupons: SEED_COUPONS,
    banners: SEED_BANNERS,
    orders: SEED_ORDERS,
    reviews: SEED_REVIEWS,
    wholesaleInquiries: [
      {
        id: "ws-seed-1",
        inquiryNumber: "RKS-WS-2026-2001",
        businessName: "Awasthi Vastra Kendra",
        contactName: "Sandeep Awasthi",
        phone: "9839067890",
        city: "Akbarpur",
        state: "Uttar Pradesh",
        pincode: "224122",
        department: "women",
        transportPreference: "Local Tanda Pickup",
        items: [
          {
            productId: "prod-1",
            slug: "jaipur-floral-pure-cambric-cotton-suit",
            title: "Jaipur Floral Pure Cambric 60×60 Cotton Unstitched Suit",
            sku: "RKS-WCS-001",
            fabric: "100% Pure Cambric 60×60 Cotton",
            colorMix: "Royal Maroon & Emerald Mix",
            meters: 24,
            unitRatePerMeter: 112,
            tierLabel: "20–34 Mtr (20% Bulk Slab)",
            lineTotal: 2688,
          },
        ],
        totalMeters: 24,
        estimatedTotal: 2688,
        status: "new",
        notes: "Require assorted floral shade lot before next week bazaar.",
        createdAt: "2026-11-28T10:30:00.000Z",
        updatedAt: "2026-11-28T10:30:00.000Z",
      },
    ],
    returnRequests: [],
    productQuestions: [
      {
        id: "qa-seed-1",
        productId: "prod-1",
        askerName: "Sana Parveen",
        question: "Does this Jaipur floral cotton suit shrink or bleed colour on first wash?",
        answer: "We recommend a gentle cold-water first soak separately. Our 60x60 pure cambric cotton is pre-finished at Tanda mills with fast reactive dyes.",
        isApproved: true,
        createdAt: "2026-11-26T10:00:00.000Z",
        answeredAt: "2026-11-26T14:00:00.000Z",
      },
    ],
    stockNotifications: [],
    settings: DEFAULT_STORE_SETTINGS,
    queries: [
      {
        id: "qry-1",
        name: "Ramesh Kumar",
        phone: "9839112233",
        email: "ramesh@example.in",
        department: "men",
        subject: "Bulk kurta-pajama fabric for family function",
        message: "Looking for 8 sets of pure cotton white kurta cloth for a wedding in Akbarpur.",
        status: "new",
        createdAt: "2026-11-29T12:15:00.000Z",
      },
    ],
    newsletter: ["customer@example.in"],
    users: [
      {
        id: "user-admin-1",
        email: adminEmail.toLowerCase(),
        fullName: "R K & Sons Admin",
        phone: "8887545425",
        role: "admin",
        passwordHash: adminHash,
        addresses: [],
        wishlist: [],
        createdAt: "2026-11-01T09:00:00.000Z",
      },
      {
        id: "user-cust-1",
        email: "customer@rkandsons.in",
        fullName: "Priya Tiwari",
        phone: "9839054321",
        role: "customer",
        passwordHash: demoUserHash,
        addresses: [
          {
            id: "addr-1",
            label: "Home",
            fullName: "Priya Tiwari",
            phone: "9839054321",
            email: "customer@rkandsons.in",
            line1: "Chintaura Mubarakpur Road, Near Post Office",
            city: "Tanda",
            state: "Uttar Pradesh",
            pincode: "224190",
            isDefault: true,
          },
        ],
        wishlist: ["prod-1", "prod-9"],
        createdAt: "2026-11-10T09:00:00.000Z",
      },
    ],
  };
}

export function readLocalStore(): LocalStoreData {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, "utf8");
      const parsed = JSON.parse(raw) as LocalStoreData;
      memoryStore = parsed;
      return parsed;
    }
  } catch {
    // Fallback to initial store if read fails
  }

  const initial = createInitialStore();
  writeLocalStore(initial);
  return initial;
}

export function writeLocalStore(data: LocalStoreData): void {
  memoryStore = data;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // Read-only serverless environments keep in-memory store for current instance
  }
}

export function mutateLocalStore<T>(
  mutator: (store: LocalStoreData) => T
): T {
  const store = readLocalStore();
  const result = mutator(store);
  writeLocalStore(store);
  return result;
}

