/**
 * SEO HELPERS: absolute URLs, the Open Graph image, safe JSON-LD.
 *
 * Relative imports on purpose (no "@/" alias): this file is unit-tested with
 * vitest, which does not read the tsconfig path alias.
 */
import type { Metadata } from "next";
import { siteConfig } from "../config/site";
import manifest from "../generated/asset-manifest.json";
import type { AssetManifest } from "./assets";
import { groszeToDecimalString } from "./format";
import type { PublicProduct } from "./types";

const photos = (manifest as AssetManifest).photos;

/** "/regulamin" → "https://example.pl/regulamin" (uses siteConfig.siteUrl). */
export function absoluteUrl(path = "/"): string {
  return new URL(path, siteConfig.siteUrl).toString();
}

/** Generated placeholder OG image (src/app/og/route.tsx), 1200 × 630. */
export const OG_FALLBACK_PATH = "/og";
export const OG_SIZE = { width: 1200, height: 630 } as const;

/**
 * Open Graph image path: the real photo once it is dropped in at
 * public/assets/photos/og-image.jpg (1200 × 630), otherwise the generated
 * paper-tag placeholder at /og.
 */
export function ogImageUrl(): string {
  return photos.ogImage ?? OG_FALLBACK_PATH;
}

/** Open Graph / Twitter image descriptor (size known only for the generated one). */
export function ogImage(): { url: string; alt: string; width?: number; height?: number } {
  const url = ogImageUrl();
  const alt = `${siteConfig.shopName}: czapki i szaliki robione ręcznie`;
  return url === OG_FALLBACK_PATH ? { url, alt, ...OG_SIZE } : { url, alt };
}

/**
 * Open Graph + Twitter block for a page. A page that sets `openGraph` replaces
 * the layout's whole object (no deep merge), so every page builds the full set.
 */
export function socialMetadata({
  title,
  description = siteConfig.description,
  path = "/",
}: {
  title: string;
  description?: string;
  path?: string;
}): Pick<Metadata, "openGraph" | "twitter"> {
  const image = ogImage();
  return {
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      siteName: siteConfig.shopName,
      url: path,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

/**
 * JSON.stringify for <script type="application/ld+json">.
 * Escapes everything that could end the script element or confuse an HTML/JS
 * parser: < > & and the line separators U+2028 / U+2029. A product name like
 * `</script><script>alert(1)</script>` stays inert text.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** Only real, absolute http(s) URLs (placeholder photos have url: null). */
function isHttpUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** Public contact URLs that exist (null in config = not set yet = skipped). */
export function sameAsUrls(): string[] {
  const { vintedProfileUrl, instagramHandle } = siteConfig.contact;
  const urls: string[] = [];
  if (isHttpUrl(vintedProfileUrl)) urls.push(vintedProfileUrl);
  if (instagramHandle) urls.push(`https://www.instagram.com/${encodeURIComponent(instagramHandle.replace(/^@/, ""))}/`);
  return urls;
}

/**
 * Organization / OnlineStore. Only once mum has confirmed the shop name.
 * No address, NIP or phone: none are invented, none are published.
 */
export function buildOrganizationJsonLd(): Record<string, unknown> | null {
  if (!siteConfig.shopNameConfirmed) return null;
  const sameAs = sameAsUrls();
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: siteConfig.shopName,
    url: absoluteUrl("/"),
    description: siteConfig.description,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

/**
 * Product ItemList. ONLY real products (never demo / example data), ONLY
 * those available right now. Sold and custom-only pieces are skipped: there
 * is no offer to describe. Returns null when there is nothing to emit.
 */
export function buildProductListJsonLd(products: readonly PublicProduct[]): Record<string, unknown> | null {
  const real = products.filter((p) => !p.isExample && p.status === "available" && isHttpUrl(p.vintedUrl));
  if (real.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: real.map((p, i) => {
      const images = p.images.map((im) => im.url).filter(isHttpUrl);
      return {
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Product",
          name: p.name,
          ...(p.description ? { description: p.description } : {}),
          ...(images.length > 0 ? { image: images } : {}),
          ...(p.colour ? { color: p.colour } : {}),
          url: p.vintedUrl,
          offers: {
            "@type": "Offer",
            price: groszeToDecimalString(p.priceGrosze),
            priceCurrency: "PLN",
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
            url: p.vintedUrl,
          },
        },
      };
    }),
  };
}
