import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";
import { AdminLoading } from "@/components/admin/ui";
import { safeAdminNext } from "@/lib/admin/redirects";

/** Admin pages depend on the session (and render a setup screen in demo mode): no instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Logowanie" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <section aria-labelledby="login-title" className="mx-auto max-w-[440px]">
      <div className="mb-8 flex flex-col items-center text-center">
        <LogoMark />
        <h1 id="login-title" className="mt-4 font-serif text-[2.25rem] leading-tight font-semibold">
          Panel mamy
        </h1>
      </div>
      <Suspense fallback={<AdminLoading />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function LoginContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const next = safeAdminNext(one(sp.next));
  const notice =
    one(sp["brak-dostepu"]) !== null
      ? "To konto nie ma dostępu do panelu."
      : one(sp.wylogowano) !== null
        ? "Wylogowano. Do zobaczenia!"
        : null;
  return <LoginForm next={next} notice={notice} />;
}

/** Small dashed circle where sister's logo goes. */
function LogoMark() {
  return (
    <div className="relative flex size-20 items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <path
          d="M50 3.5 C 76 2.8, 97 22, 96.4 50.5 C 95.8 77, 75 97.2, 49 96.5 C 23 95.9, 3.1 76, 3.8 49 C 4.4 23, 24.5 4.1, 50 3.5 Z"
          fill="none"
          stroke="var(--bark)"
          strokeWidth="1.6"
          strokeDasharray="6 5"
        />
      </svg>
      <span className="t-hand text-[1.125rem]!">logo</span>
    </div>
  );
}
