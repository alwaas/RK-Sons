import { revalidatePath } from "next/cache";
import { SEED_CATEGORIES } from "@/data/seed";

export function revalidateStorefront(productSlug?: string) {
  try {
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/shop");
    for (const cat of SEED_CATEGORIES) {
      revalidatePath(cat.route);
    }
    if (productSlug) {
      revalidatePath(`/products/${productSlug}`);
    }
  } catch {
    // Safe no-op outside Next.js server runtime (e.g. unit tests)
  }
}
