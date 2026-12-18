import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * AUTH GUARD for every admin page, server action and route handler.
 * Hiding buttons in the UI is not security: each entry point calls one of
 * these on the server. Uses getUser() (verified by Supabase Auth on every
 * call), never getSession() (which only trusts the cookie), then asks the
 * database is_admin() (same function the RLS policies use).
 */

export type AdminContext = { supabase: SupabaseClient; user: User };

export type AdminCheck =
  | { state: "not-configured" }
  | { state: "signed-out" }
  | { state: "not-admin"; supabase: SupabaseClient; user: User }
  | { state: "admin"; supabase: SupabaseClient; user: User };

async function checkAdmin(): Promise<AdminCheck> {
  const supabase = await createServerSupabase();
  if (!supabase) return { state: "not-configured" };
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { state: "signed-out" };
  const { data: isAdmin, error: rpcError } = await supabase.rpc("is_admin");
  if (rpcError) {
    console.error("[admin] is_admin() failed", rpcError.message);
    return { state: "not-admin", supabase, user: data.user };
  }
  return isAdmin === true
    ? { state: "admin", supabase, user: data.user }
    : { state: "not-admin", supabase, user: data.user };
}

/** Deduplicated within one render (layout + page share the result). */
export const getAdminCheck = cache(checkAdmin);

/** For pages and server actions: redirects when not an admin. */
export async function requireAdmin(): Promise<AdminContext> {
  const check = await getAdminCheck();
  switch (check.state) {
    case "admin":
      return { supabase: check.supabase, user: check.user };
    case "not-configured":
      redirect("/admin");
    case "signed-out":
      redirect("/admin/logowanie");
    case "not-admin":
      // Route handler signs this non-admin session out and explains.
      redirect("/auth/brak-dostepu");
  }
}

/** For route handlers that answer JSON: null instead of a redirect. */
export async function getAdminOrNull(): Promise<AdminContext | null> {
  const check = await getAdminCheck();
  return check.state === "admin" ? { supabase: check.supabase, user: check.user } : null;
}
