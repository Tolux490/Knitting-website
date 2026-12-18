import Link from "next/link";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { YarnBallArt } from "@/components/art/YarnBallArt";
import { getAdminCheck } from "@/lib/admin/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { signOutAction } from "@/app/admin/_actions/auth";

export function AdminTopBar() {
  return (
    <header className="border-b border-kraft-line bg-paper">
      <div className="mx-auto flex min-h-[72px] max-w-[640px] items-center justify-between gap-3 px-5">
        <Link href="/admin" className="flex min-h-[48px] items-center gap-3 no-underline">
          <YarnBallArt size={32} className="shrink-0" />
          <span className="flex flex-col leading-tight">
            <span className="font-serif text-[1.125rem] font-semibold text-ink">{siteConfig.shopName}</span>
            <span className="t-hand text-[1.125rem]!">Panel mamy</span>
          </span>
        </Link>
        {isSupabaseConfigured() ? (
          <Suspense fallback={null}>
            <SignOutSlot />
          </Suspense>
        ) : null}
      </div>
    </header>
  );
}

async function SignOutSlot() {
  const check = await getAdminCheck();
  if (check.state !== "admin" && check.state !== "not-admin") return null;
  return (
    <form action={signOutAction}>
      <button type="submit" className="btn btn-secondary min-h-[48px]! px-4! text-[1.125rem]!">
        Wyloguj się
      </button>
    </form>
  );
}
