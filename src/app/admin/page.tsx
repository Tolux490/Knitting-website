import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { YarnBallArt } from "@/components/art/YarnBallArt";
import { ProductList } from "@/components/admin/ProductList";
import { AdminHeading, AdminLoading, KraftCard, Notice } from "@/components/admin/ui";
import { listAdminProducts } from "@/lib/admin/data";

/** Admin pages depend on the session (and render a setup screen in demo mode): no instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Twoje rzeczy" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminHomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <section aria-labelledby="list-title">
      <AdminHeading id="list-title">Twoje rzeczy</AdminHeading>
      <Link href="/admin/produkt/nowy" className="btn btn-primary btn-block mb-8 min-h-[64px]! text-[1.25rem]!">
        <span aria-hidden="true" className="text-[1.5rem] leading-none">
          +
        </span>
        Dodaj produkt
      </Link>
      <Suspense fallback={<AdminLoading label="Wczytuję Twoje rzeczy…" />}>
        <ListContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function ListContent({ searchParams }: { searchParams: SearchParams }) {
  // listAdminProducts() runs requireAdmin() first (redirects if not allowed).
  const [{ products, error }, sp] = await Promise.all([listAdminProducts(), searchParams]);
  const message = sp.haslo === "zmienione" ? "Nowe hasło zapisane." : null;

  if (error) {
    return (
      <Notice tone="error" role="alert">
        Nie udało się wczytać listy. Odśwież stronę za chwilę. Jeśli to się powtarza, napisz do Antoniego.
      </Notice>
    );
  }
  if (products.length === 0) {
    return (
      <KraftCard className="flex flex-col items-center gap-4 py-10 text-center">
        <YarnBallArt size={72} />
        <p className="font-serif text-[1.5rem] font-semibold">Jeszcze nic tu nie ma.</p>
        <p className="max-w-[30ch] text-[1.125rem] text-ink-soft">
          Kiedy skończysz czapkę albo szalik, dotknij „Dodaj produkt”. To zajmie minutę.
        </p>
      </KraftCard>
    );
  }
  return <ProductList products={products} initialMessage={message} />;
}
