import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/db/supabase-client";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseMode = isSupabaseConfigured();
  let supabaseDbReady: boolean | null = null;
  let supabaseDbIssue: string | undefined;

  if (supabaseMode) {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { error } = await sb.from("products").select("id").limit(1);
      supabaseDbReady = !error;
      if (error) {
        supabaseDbIssue = error.code
          ? `DB ${error.code}: ${error.message}`
          : error.message;
      }
    } else {
      supabaseDbReady = false;
      supabaseDbIssue = "Supabase client could not initialize";
    }
  }

  const [products, categories] = await Promise.all([
    db.getProducts({ includeInactive: false }),
    db.getCategories(),
  ]);

  return NextResponse.json({
    ok: true,
    service: "r-k-and-sons",
    mode: supabaseMode ? "supabase" : "local-json",
    supabaseDbReady,
    ...(supabaseDbIssue ? { supabaseDbIssue } : {}),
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
