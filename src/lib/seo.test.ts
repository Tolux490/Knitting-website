import { describe, expect, it } from "vitest";
import { buildProductListJsonLd, safeJsonLd } from "./seo";
import type { PublicProduct } from "./types";

const evil = "</script><script>alert(1)</script>";

function product(overrides: Partial<PublicProduct> = {}): PublicProduct {
  return {
    id: "p1",
    name: "Czapka morska",
    slug: "czapka-morska",
    type: "hat",
    priceGrosze: 14950,
    vintedUrl: "https://www.vinted.pl/items/123-czapka",
    status: "available",
    yarn: null,
    size: null,
    hours: null,
    colour: null,
    description: null,
    sortOrder: 0,
    soldAt: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    images: [],
    isExample: false,
    ...overrides,
  };
}

describe("safeJsonLd", () => {
  it("escapes a closing script tag so it cannot break out", () => {
    const out = safeJsonLd({ name: evil });
    expect(out).not.toContain("<");
    expect(out).not.toContain(">");
    expect(out.toLowerCase()).not.toContain("</script");
    expect(out).toContain("\\u003c/script\\u003e");
  });

  it("escapes & and the U+2028 / U+2029 line separators", () => {
    const out = safeJsonLd({ a: "x & y", b: "line\u2028sep\u2029end" });
    expect(out).not.toContain("&");
    expect(out).not.toContain("\u2028");
    expect(out).not.toContain("\u2029");
    expect(out).toContain("\\u0026");
    expect(out).toContain("\\u2028");
    expect(out).toContain("\\u2029");
  });

  it("round-trips to the exact original data", () => {
    const data = { name: evil, note: "ą ć ę ł ń ó ś ź ż & <b>\u2028" };
    expect(JSON.parse(safeJsonLd(data))).toEqual(data);
  });
});

describe("buildProductListJsonLd", () => {
  it("escapes a malicious product name end to end", () => {
    const ld = buildProductListJsonLd([product({ name: evil })]);
    expect(ld).not.toBeNull();
    const html = safeJsonLd(ld);
    expect(html.toLowerCase()).not.toContain("</script");
    expect(html).not.toContain("<");
    expect(JSON.stringify(JSON.parse(html))).toContain("alert(1)");
  });

  it("emits price in PLN from grosze and InStock", () => {
    const ld = buildProductListJsonLd([product()]) as {
      itemListElement: { item: { url: string; offers: Record<string, string> } }[];
    };
    const item = ld.itemListElement[0].item;
    expect(item.offers.price).toBe("149.50");
    expect(item.offers.priceCurrency).toBe("PLN");
    expect(item.offers.availability).toBe("https://schema.org/InStock");
    expect(item.url).toBe("https://www.vinted.pl/items/123-czapka");
  });

  it("never emits example, sold or custom-only products", () => {
    expect(buildProductListJsonLd([product({ isExample: true })])).toBeNull();
    expect(buildProductListJsonLd([product({ status: "sold" })])).toBeNull();
    expect(buildProductListJsonLd([product({ status: "custom" })])).toBeNull();
    expect(buildProductListJsonLd([])).toBeNull();
  });

  it("includes only real image URLs", () => {
    const ld = buildProductListJsonLd([
      product({
        images: [
          { id: "a", url: null, alt: "x", sortOrder: 0 },
          { id: "b", url: "https://abc.supabase.co/storage/v1/object/public/product-images/a.jpg", alt: "y", sortOrder: 1 },
        ],
      }),
    ]) as { itemListElement: { item: { image?: string[] } }[] };
    expect(ld.itemListElement[0].item.image).toEqual([
      "https://abc.supabase.co/storage/v1/object/public/product-images/a.jpg",
    ]);
  });
});
