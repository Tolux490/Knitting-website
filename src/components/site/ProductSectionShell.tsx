import { SectionHeading } from "@/components/ui/SectionHeading";

export const PRODUCTS_HEADING_ID = "dostepne-tytul";

/**
 * Frame of the "Dostępne od ręki" section. Shared by ProductSection and its
 * Suspense fallback so the heading never jumps when products arrive.
 */
export function ProductSectionShell({
  children,
  busy = false,
}: {
  children: React.ReactNode;
  busy?: boolean;
}) {
  return (
    <section
      id="dostepne"
      aria-labelledby={PRODUCTS_HEADING_ID}
      aria-busy={busy || undefined}
      className="section relative scroll-mt-4"
    >
      <div className="page-container">
        <SectionHeading id={PRODUCTS_HEADING_ID} kicker="czekają na nowy dom">
          Dostępne od ręki
        </SectionHeading>
        {children}
      </div>
    </section>
  );
}
