import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewPasswordForm } from "@/components/admin/ResetForms";
import { AdminHeading, AdminLoading, Notice } from "@/components/admin/ui";
import { getAdminCheck } from "@/lib/admin/auth";

/** Admin pages depend on the session (and render a setup screen in demo mode): no instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Nowe hasło" };

export default function NewPasswordPage() {
  return (
    <section aria-labelledby="new-pw-title" className="mx-auto max-w-[440px]">
      <AdminHeading id="new-pw-title" kicker="prawie gotowe">
        Ustaw nowe hasło
      </AdminHeading>
      <Suspense fallback={<AdminLoading />}>
        <NewPasswordContent />
      </Suspense>
    </section>
  );
}

/** Needs the short session created by the e-mail link (/auth/confirm). */
async function NewPasswordContent() {
  const check = await getAdminCheck();
  if (check.state === "signed-out" || check.state === "not-configured") {
    return (
      <div className="space-y-6">
        <Notice>Żeby ustawić nowe hasło, otwórz link z e-maila. Jeśli link wygasł, poproś o nowy.</Notice>
        <Link href="/admin/przypomnij-haslo" className="btn btn-primary btn-block min-h-[56px]! text-[1.125rem]!">
          Poproś o nowy link
        </Link>
      </div>
    );
  }
  return <NewPasswordForm />;
}
