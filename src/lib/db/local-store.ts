import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_ORDERS,
  SEED_PRODUCTS,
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
  StoreSettings,
  UserProfile,
} from "@/types/store";

export interface LocalStoreData {
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  banners: Banner[];
  orders: Order[];
  reviews: ProductReview[];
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
  const adminPass = process.env.ADMIN_PASSWORD || "RkSons@Tanda2026";
  const adminHash = bcrypt.hashSync(adminPass, 10);
  const demoUserHash = bcrypt.hashSync("Customer@123", 10);

  return {
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS,
    coupons: SEED_COUPONS,
    banners: SEED_BANNERS,
    orders: SEED_ORDERS,
    reviews: [],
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

