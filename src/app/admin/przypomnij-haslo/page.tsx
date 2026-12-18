import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestResetForm } from "@/components/admin/ResetForms";
import { AdminHeading, AdminLoading } from "@/components/admin/ui";

/** Admin pages depend on the session (and render a setup screen in demo mode): no instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Nie pamiętam hasła" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function ForgotPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <section aria-labelledby="reset-title" className="mx-auto max-w-[440px]">
      <AdminHeading id="reset-title" kicker="spokojnie, to się zdarza">
        Nie pamiętam hasła
      </AdminHeading>
      <p className="mb-6 text-[1.125rem]">Wpisz swój e-mail. Wyślemy link, przez który ustawisz nowe hasło.</p>
      <Suspense fallback={<AdminLoading />}>
        <ResetContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function ResetContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  return <RequestResetForm expired={sp.link === "wygasl"} />;
}
