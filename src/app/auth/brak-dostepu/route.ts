import { NextResponse, type NextRequest } from "next/server";
import { getAdminCheck } from "@/lib/admin/auth";

/**
 * Someone is logged in with an account that is not an admin (e.g. arrived
 * via an e-mail link). Server components cannot change cookies, so the guard
 * sends them here: we end that session and explain on the login page.
 * Admins are never signed out by this URL (so a stray link cannot log mum out).
 */
export async function GET(request: NextRequest) {
  const check = await getAdminCheck();
  if (check.state === "not-admin") await check.supabase.auth.signOut();
  const target =
    check.state === "admin" ? "/admin" : check.state === "not-admin" ? "/admin/logowanie?brak-dostepu=1" : "/admin/logowanie";
  return NextResponse.redirect(new URL(target, request.nextUrl.origin));
}
