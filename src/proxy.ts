import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { authCookieOptions } from "@/lib/supabase/server";

/**
 * PROXY (formerly middleware) for /admin and /auth only.
 * 1. Refreshes the Supabase session and writes the new tokens back as
 *    httpOnly cookies (browser JS never sees them).
 * 2. Sends logged-out visitors from admin pages to the login page.
 * This is a convenience redirect, not the security boundary: every admin
 * page, server action and route handler calls requireAdmin() itself, and the
 * database checks is_admin() in Row Level Security.
 */

const OPEN_ADMIN_PATHS = new Set(["/admin/logowanie", "/admin/przypomnij-haslo", "/admin/nowe-haslo"]);

export async function proxy(request: NextRequest) {
  const env = getSupabaseEnv();
  // Demo mode: no keys yet. Pages show the setup screen.
  if (!env) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.anonKey, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, {
            ...options,
            ...authCookieOptions,
            maxAge: options.maxAge === 0 ? 0 : authCookieOptions.maxAge,
          });
        }
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  // Must run before anything else: refreshes an expired access token.
  let signedIn = false;
  try {
    const { data } = await supabase.auth.getUser();
    signedIn = Boolean(data.user);
  } catch {
    signedIn = false;
  }

  const path = request.nextUrl.pathname.replace(/\/+$/, "") || "/";
  const isAdminPage = path === "/admin" || path.startsWith("/admin/");
  const isApi = path.startsWith("/admin/api/"); // answers 401 JSON itself
  if (isAdminPage && !isApi && !signedIn && !OPEN_ADMIN_PATHS.has(path)) {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/logowanie";
    login.search = "";
    if (path !== "/admin") login.searchParams.set("next", `${path}${request.nextUrl.search}`);
    const redirect = NextResponse.redirect(login);
    // Keep any cookie changes (e.g. a cleared, expired session).
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/auth/:path*"],
};
