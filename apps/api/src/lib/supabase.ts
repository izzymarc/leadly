import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "../config.js";

let admin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (!config.supabaseUrl || !config.supabaseServiceKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
  }
  if (!admin) {
    admin = createClient(config.supabaseUrl, config.supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return admin;
}

export function isSupabaseEnabled(): boolean {
  return Boolean(config.supabaseUrl && config.supabaseServiceKey);
}

let authClient: SupabaseClient | null = null;

/** Anon client for password sign-in (service role cannot sign in as users). */
export function getSupabaseAuth(): SupabaseClient {
  if (!config.supabaseUrl || !config.supabaseAnonKey) {
    throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY are required");
  }
  if (!authClient) {
    authClient = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return authClient;
}
