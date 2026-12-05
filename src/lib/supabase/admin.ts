import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getServerEnv } from "@/lib/env";

/**
 * Restricted privileged Supabase client using SUPABASE_SECRET_KEY.
 * Bypasses RLS: use ONLY in audited server-side endpoints (public token lookup,
 * transactional submission RPC, and internal Google Workspace outbox workers).
 */
export function createAdminSupabaseClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "createAdminSupabaseClient() must never be called in browser code."
    );
  }

  const { NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY } = getServerEnv();

  return createClient<Database>(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
