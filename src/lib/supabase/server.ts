import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./env";

/**
 * Cookie-based Supabase client for the ADMIN (server components, server
 * actions, route handlers). The session lives only in httpOnly cookies:
 * browser JavaScript never sees the access/refresh tokens, and the browser
 * never talks to Supabase directly.
 */
export const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  // Mum stays logged in on her phone for a long time (refreshed by proxy.ts).
  maxAge: 60 * 60 * 24 * 180,
};

export async function createServerSupabase() {
  const env = getSupabaseEnv();
  if (!env) return null;
  const cookieStore = await cookies();
  return createServerClient(env.url, env.anonKey, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, { ...options, ...authCookieOptions, maxAge: options.maxAge === 0 ? 0 : authCookieOptions.maxAge });
          }
        } catch {
          // Called from a Server Component: cookies are read-only there.
          // proxy.ts refreshes the session, so this is safe to ignore.
        }
      },
    },
  });
}
