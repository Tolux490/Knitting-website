import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { safeAdminNext } from "@/lib/admin/redirects";

/**
 * Landing page for links in Supabase e-mails (password reset, invite).
 * Supports both link styles:
 *  - ?token_hash=…&type=recovery  (recommended e-mail template, verifyOtp)
 *  - ?code=…                      (PKCE, exchangeCodeForSession)
 * `next` must be a relative /admin path (open-redirect safe).
 */
const OTP_TYPES = new Set<EmailOtpType>(["recovery", "invite", "magiclink", "email", "signup", "email_change"]);

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeAdminNext(url.searchParams.get("next"), "/admin/nowe-haslo");
  const fail = new URL("/admin/przypomnij-haslo?link=wygasl", url.origin);

  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.redirect(new URL("/admin", url.origin));

  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const code = url.searchParams.get("code");

  if (tokenHash && type && OTP_TYPES.has(type) && tokenHash.length < 512) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  } else if (code && code.length < 512) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(fail);
}
