import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

/** The service-role key. Server only: it bypasses RLS and must never reach the browser. */
export function getServiceRoleKey(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  return key;
}

/**
 * Cookie-less, service-role client for trusted server code (contact form
 * inserts, analytics events). Never import this from a Client Component.
 */
export function createServiceSupabase() {
  const { url } = getSupabaseEnv();
  return createClient<Database>(url, getServiceRoleKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
