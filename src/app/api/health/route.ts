import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/db/supabase-client";

export const dynamic = "force-dynamic";

export async function GET() {
  const [products, categories] = await Promise.all([
    db.getProducts({ includeInactive: false }),
    db.getCategories(),
  ]);

  return NextResponse.json({
    ok: true,
    service: "r-k-and-sons",
    mode: isSupabaseConfigured() ? "supabase" : "local-json",
    activeProducts: products.length,
    categories: categories.length,
    timestamp: new Date().toISOString(),
  });
}
