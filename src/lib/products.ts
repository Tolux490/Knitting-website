import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { siteConfig } from "@/config/site";
import { demoProducts } from "./demo-products";
import { decimalToGrosze } from "./format";
import { createPublicSupabase } from "./supabase/public";
import { publicImageUrl } from "./supabase/env";
import type { Product, ProductImage, ProductStatus, ProductType, PublicProduct } from "./types";

/**
 * CENTRAL PRODUCTS DATA LAYER
 * Public pages call ONLY getPublicProducts(). They never hardcode product cards.
 * Admin data access lives in src/lib/admin-products.ts (session-based).
 */

export const PRODUCTS_CACHE_TAG = "products";

/** Row shape returned by `select *, product_images(*)`. */
export type ProductRow = {
  id: string;
  name: string;
  slug: string;
  type: ProductType;
  price_pln: number | string;
  vinted_url: string;
  status: ProductStatus;
  status_before_hidden: ProductStatus | null;
  yarn: string | null;
  size: string | null;
  hours: number | string | null;
  colour: string | null;
  description: string | null;
  sort_order: number;
  sold_at: string | null;
  created_at: string;
  updated_at: string;
  product_images?: {
    id: string;
    storage_path: string;
    alt_text: string | null;
    sort_order: number;
  }[];
};

export const PRODUCT_SELECT =
  "id,name,slug,type,price_pln,vinted_url,status,status_before_hidden,yarn,size,hours,colour,description,sort_order,sold_at,created_at,updated_at,product_images(id,storage_path,alt_text,sort_order)";

/** Default alt text if mum did not write one. */
export function defaultAlt(name: string, index: number): string {
  return index === 0 ? `${name}, ręcznie robione na drutach` : `${name}, zdjęcie ${index + 1}`;
}

export function rowToProduct(row: ProductRow): Product {
  const images: ProductImage[] = (row.product_images ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .slice(0, 3)
    .map((im, i) => ({
      id: im.id,
      url: publicImageUrl(im.storage_path),
      alt: im.alt_text?.trim() || defaultAlt(row.name, i),
      sortOrder: im.sort_order,
    }));
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    type: row.type,
    priceGrosze: decimalToGrosze(row.price_pln),
    vintedUrl: row.vinted_url,
    status: row.status,
    yarn: row.yarn,
    size: row.size,
    hours: row.hours === null ? null : Number(row.hours),
    colour: row.colour,
    description: row.description,
    sortOrder: row.sort_order,
    soldAt: row.sold_at,
    createdAt: row.created_at,
    images,
    isExample: false,
  };
}

const statusRank: Record<string, number> = { available: 0, custom: 1, sold: 2 };

/** Available first, then custom-only, then recently sold. */
export function sortPublic(products: PublicProduct[]): PublicProduct[] {
  return products.slice().sort((a, b) => {
    const s = statusRank[a.status] - statusRank[b.status];
    if (s !== 0) return s;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export type PublicProductsResult = {
  products: PublicProduct[];
  /** true when showing example data (no Supabase): page must be noindex. */
  isDemo: boolean;
  /** true if the database could not be reached (show a calm message). */
  error: boolean;
};

/**
 * Products for the public homepage. Cached on the server and invalidated with
 * updateTag(PRODUCTS_CACHE_TAG) whenever mum changes something in the admin.
 */
export async function getPublicProducts(): Promise<PublicProductsResult> {
  "use cache";
  cacheTag(PRODUCTS_CACHE_TAG);
  cacheLife("minutes");

  const supabase = createPublicSupabase();
  if (!supabase) {
    return { products: sortPublic(demoProducts), isDemo: true, error: false };
  }

  const soldCutoff = new Date(Date.now() - siteConfig.soldVisibleDays * 86_400_000).toISOString();

  // RLS already hides `hidden` rows from anon; the filter here is belt and braces.
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .in("status", ["available", "custom", "sold"])
    .or(`status.neq.sold,sold_at.gte.${soldCutoff}`)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(60);

  if (error || !data) {
    console.error("[products] public read failed", error?.message);
    return { products: [], isDemo: false, error: true };
  }

  const products = (data as ProductRow[])
    .map(rowToProduct)
    .filter((p): p is PublicProduct => p.status !== "hidden");
  return { products: sortPublic(products), isDemo: false, error: false };
}

/** Lightweight demo-mode check usable in metadata / robots without fetching. */
export { isSupabaseConfigured } from "./supabase/env";
