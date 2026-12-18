import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductForm, type ProductFormInitial } from "@/components/admin/ProductForm";
import { AdminHeading, AdminLoading, BackLink, KraftCard } from "@/components/admin/ui";
import { getAdminProduct, type AdminProduct } from "@/lib/admin/data";
import { groszeToDecimalString } from "@/lib/format";

/** Admin pages depend on the session (and render a setup screen in demo mode): no instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Edytuj produkt" };

type Params = Promise<{ id: string }>;

export default function EditProductPage({ params }: { params: Params }) {
  return (
    <section aria-labelledby="edit-title">
      <BackLink />
      <AdminHeading id="edit-title">Edytuj produkt</AdminHeading>
      <Suspense fallback={<AdminLoading label="Wczytuję produkt…" />}>
        <EditContent params={params} />
      </Suspense>
    </section>
  );
}

async function EditContent({ params }: { params: Params }) {
  const { id } = await params;
  // getAdminProduct() runs requireAdmin() and validates the id.
  const product = await getAdminProduct(id);
  if (!product) {
    return (
      <KraftCard className="space-y-4 text-center">
        <p className="font-serif text-[1.5rem] font-semibold">Nie ma takiego produktu.</p>
        <p className="text-[1.125rem] text-ink-soft">Może został już usunięty. Wróć do listy i wybierz inny.</p>
        <Link href="/admin" className="btn btn-primary btn-block min-h-[56px]! text-[1.125rem]!">
          Wróć do listy
        </Link>
      </KraftCard>
    );
  }
  return <ProductForm initial={toInitial(product)} />;
}

/** Numbers → the way mum types them (Polish comma). */
function toInitial(p: AdminProduct): ProductFormInitial {
  const price = groszeToDecimalString(p.priceGrosze).replace(/\.00$/, "").replace(".", ",");
  return {
    id: p.id,
    name: p.name,
    price,
    type: p.type,
    vintedUrl: p.vintedUrl,
    status: p.status,
    yarn: p.yarn ?? "",
    size: p.size ?? "",
    hours: p.hours === null ? "" : String(p.hours).replace(".", ","),
    colour: p.colour ?? "",
    description: p.description ?? "",
    altText: p.images[0]?.alt ?? "",
    images: p.images.map((im) => ({ path: im.path, url: im.url })),
  };
}
