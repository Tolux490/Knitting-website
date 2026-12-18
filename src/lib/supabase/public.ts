import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";

/**
 * Anonymous, cookie-less Supabase client for PUBLIC reads on the server.
 * Uses only the public anon key; Row Level Security decides what it can see
 * (never hidden products, never writes). Safe inside 'use cache' functions
 * because it does not read request cookies.
 */
export function createPublicSupabase(): SupabaseClient | null {
  const env = getSupabaseEnv();
  if (!env) return null;
  return createClient(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
