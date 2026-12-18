import { getPublicProducts } from "@/lib/products";
import { buildOrganizationJsonLd, buildProductListJsonLd, safeJsonLd } from "@/lib/seo";

/**
 * JSON-LD for search engines (server component).
 *  - OnlineStore: only when siteConfig.shopNameConfirmed is true.
 *  - Product ItemList: only real products (never demo data), only "available".
 * Renders nothing at all while the site runs on example data.
 *
 * getPublicProducts() is a 'use cache' function, so this can sit in the
 * static shell of the homepage (it shares the cache entry with the grid).
 */
export async function StructuredData() {
  const organization = buildOrganizationJsonLd();
  const { products, isDemo, error } = await getPublicProducts();
  const productList = isDemo || error ? null : buildProductListJsonLd(products);

  const blocks = [organization, productList].filter((b): b is Record<string, unknown> => b !== null);
  if (blocks.length === 0) return null;

  return (
    <>
      {blocks.map((block, i) => (
        <script
          key={i}
          type="application/ld+json"
          // safeJsonLd escapes < > & U+2028 U+2029: product names cannot break out of the tag.
          dangerouslySetInnerHTML={{ __html: safeJsonLd(block) }}
        />
      ))}
    </>
  );
}
