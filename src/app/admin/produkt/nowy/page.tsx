import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin/ProductForm";
import { AdminHeading, AdminLoading, BackLink } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

/** Admin pages depend on the session (and render a setup screen in demo mode): no instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Nowy produkt" };

export default function NewProductPage() {
  return (
    <section aria-labelledby="new-title">
      <BackLink />
      <AdminHeading id="new-title">Nowy produkt</AdminHeading>
      <Suspense fallback={<AdminLoading />}>
        <GuardedForm />
      </Suspense>
    </section>
  );
}

async function GuardedForm() {
  await requireAdmin();
  return <ProductForm />;
}
