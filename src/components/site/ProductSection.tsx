import { siteConfig } from "@/config/site";
import { getPublicProducts } from "@/lib/products";
import { Przyklad } from "@/components/ui/Przyklad";
import { ProductGrid } from "./ProductGrid";
import { ProductSectionShell } from "./ProductSectionShell";

/**
 * "Dostępne od ręki": paper tags for everything mum has ready (available first,
 * then made-to-order, then recently sold). Reads ONLY through getPublicProducts().
 */
export async function ProductSection() {
  const { products, isDemo, error } = await getPublicProducts();
  const shown = products.slice(0, siteConfig.homepageProductLimit);
  const vintedUrl = siteConfig.contact.vintedProfileUrl;

  return (
    <ProductSectionShell>
      {isDemo ? (
        <p className="t-small mt-4 flex max-w-[var(--text-max)] flex-wrap items-center gap-x-2 gap-y-1 text-ink-soft">
          <Przyklad />
          <span>Przykładowe rzeczy. Prawdziwe pojawią się, gdy mama doda je w panelu.</span>
        </p>
      ) : null}

      {error ? (
        <div className="mt-8 max-w-[var(--text-max)] border-l-2 border-bark pl-4" role="status">
          <p className="t-hand">Coś się zaplątało.</p>
          <p className="mt-1 text-ink-soft">
            Nie udało się teraz wczytać rzeczy. Spróbuj odświeżyć stronę za chwilę.
            {vintedUrl ? " Wszystko, co mama ma gotowe, jest też na Vinted." : null}
          </p>
        </div>
      ) : (
        <ProductGrid products={shown} />
      )}

      <p className="mt-12 text-center text-ink-soft lg:mt-16">
        {vintedUrl ? (
          <a href={vintedUrl} target="_blank" rel="noopener noreferrer" className="text-link">
            Wszystkie rzeczy są też na moim profilu Vinted
            <span className="sr-only"> (otwiera Vinted w nowej karcie)</span>
          </a>
        ) : (
          <>
            Wszystkie rzeczy są też na moim profilu Vinted{" "}
            <span className="whitespace-nowrap text-bark">[link do profilu Vinted]</span>
          </>
        )}
      </p>
    </ProductSectionShell>
  );
}
