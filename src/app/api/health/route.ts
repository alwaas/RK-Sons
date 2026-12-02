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
    serviceRoleConfigured: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    sessionSecretConfigured: Boolean(
      process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ),
    adminEnvConfigured: Boolean(
      process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD
    ),
    activeProducts: products.length,
    categories: categories.length,
    timestamp: new Date().toISOString(),
  });
}
