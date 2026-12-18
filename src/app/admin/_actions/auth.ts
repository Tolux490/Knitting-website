"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { siteConfig } from "@/config/site";
import { createServerSupabase } from "@/lib/supabase/server";
import { safeAdminNext } from "@/lib/admin/redirects";
import { emailSchema, loginSchema, newPasswordSchema } from "@/lib/admin/schemas";
import { canTryLogin, clearLoginFailures, failureDelay, hit, recordFailedLogin } from "@/lib/admin/rate-limit";

export type FormState = {
  /** Incremented on each error so the form shakes once per failed try. */
  attempt: number;
  error: string | null;
  fieldErrors?: Record<string, string>;
  done?: boolean;
};

const NOT_CONNECTED = "Panel jeszcze nie jest podłączony. Antoni musi dodać klucze Supabase.";
const LOGIN_FAILED = "Nie udało się zalogować. Sprawdź e-mail i hasło.";
const NO_ACCESS = "To konto nie ma dostępu do panelu.";
const TOO_MANY = "Za dużo prób. Odczekaj 10 minut i spróbuj jeszcze raz.";

async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || h.get("x-real-ip") || "unknown").slice(0, 64);
}

export async function signInAction(prev: FormState, formData: FormData): Promise<FormState> {
  const attempt = prev.attempt + 1;
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { attempt, error: LOGIN_FAILED };

  const supabase = await createServerSupabase();
  if (!supabase) return { attempt, error: NOT_CONNECTED };

  const { email, password } = parsed.data;
  const ip = await clientIp();
  if (!canTryLogin(ip, email)) {
    await failureDelay();
    return { attempt, error: TOO_MANY };
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    recordFailedLogin(ip, email);
    await failureDelay();
    if (error.status === 429) return { attempt, error: TOO_MANY };
    return { attempt, error: LOGIN_FAILED };
  }

  const { data: isAdmin, error: rpcError } = await supabase.rpc("is_admin");
  if (rpcError || isAdmin !== true) {
    // A valid account that is not mum's or Antoni's: never keep its session.
    await supabase.auth.signOut();
    return { attempt, error: NO_ACCESS };
  }

  clearLoginFailures(ip, email);
  redirect(safeAdminNext(String(formData.get("next") ?? "")));
}

export async function signOutAction(): Promise<void> {
  const supabase = await createServerSupabase();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/logowanie?wylogowano=1");
}

/** Always the same neutral answer: never reveals whether an account exists. */
export async function requestResetAction(prev: FormState, formData: FormData): Promise<FormState> {
  const attempt = prev.attempt + 1;
  const parsed = emailSchema.safeParse(String(formData.get("email") ?? ""));
  if (!parsed.success) {
    return { attempt, error: null, fieldErrors: { email: "Wpisz adres e-mail, np. mama@example.com." } };
  }
  const supabase = await createServerSupabase();
  if (!supabase) return { attempt, error: NOT_CONNECTED };

  const ip = await clientIp();
  if (hit(`reset:${ip}`, 5) && hit(`reset-mail:${parsed.data}`, 3)) {
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${siteConfig.siteUrl}/auth/confirm?next=/admin/nowe-haslo`,
    });
    if (error) console.error("[admin] reset e-mail failed", error.status);
  } else {
    await failureDelay();
  }
  return { attempt, error: null, done: true };
}

export async function setNewPasswordAction(prev: FormState, formData: FormData): Promise<FormState> {
  const attempt = prev.attempt + 1;
  const parsed = newPasswordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    repeat: String(formData.get("repeat") ?? ""),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "password");
      fieldErrors[key] ??= issue.message;
    }
    return { attempt, error: null, fieldErrors };
  }
  const supabase = await createServerSupabase();
  if (!supabase) return { attempt, error: NOT_CONNECTED };

  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return {
      attempt,
      error: "Link z e-maila już wygasł. Poproś o nowy na stronie „Nie pamiętam hasła”.",
    };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const samePassword = error.code === "same_password";
    const weak = error.code === "weak_password";
    return {
      attempt,
      error: samePassword
        ? "To jest to samo hasło co wcześniej. Wpisz nowe."
        : weak
          ? "To hasło jest za słabe. Wymyśl dłuższe, np. kilka słów razem."
          : "Nie udało się zmienić hasła. Spróbuj jeszcze raz za chwilę.",
    };
  }
  redirect("/admin?haslo=zmienione");
}
