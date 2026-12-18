import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DoneCheck } from "@/components/admin/DoneCheck";
import { AdminLoading } from "@/components/admin/ui";
import { getAdminProduct } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/auth";

/** Admin pages depend on the session (and render a setup screen in demo mode): no instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Gotowe" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function DonePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <DoneContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DoneContent({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  const isNew = sp.nowy === "1";
  const product = id ? await getAdminProduct(id) : null;

  const line =
    product?.status === "hidden"
      ? "Produkt jest ukryty, nie widać go na stronie."
      : product?.status === "sold"
        ? "Produkt jest na stronie z pieczątką „sprzedane”."
        : "Produkt jest już na stronie.";

  return (
    <section aria-labelledby="done-title" className="flex flex-col items-center pt-4 text-center">
      <DoneCheck />
      <h1 id="done-title" className="mt-6 font-serif text-[2.5rem] leading-tight font-semibold">
        {isNew ? "Dodane." : "Zapisane."}
      </h1>
      <p role="status" className="mt-3 max-w-[28ch] text-[1.25rem] text-ink-soft">
        {line}
      </p>
      {product ? <p className="t-hand mt-4 text-[1.3125rem]!">{product.name}</p> : null}
      <div className="mt-10 flex w-full max-w-[420px] flex-col gap-3">
        <Link href="/#dostepne" className="btn btn-secondary btn-block min-h-[60px]! text-[1.1875rem]!">
          Zobacz na stronie
        </Link>
        <Link href="/admin/produkt/nowy" className="btn btn-primary btn-block min-h-[60px]! text-[1.1875rem]!">
          Dodaj kolejny
        </Link>
        <Link href="/admin" className="text-link mt-2 inline-flex min-h-[48px] items-center justify-center text-[1.125rem]">
          Wróć do listy
        </Link>
      </div>
    </section>
  );
}
