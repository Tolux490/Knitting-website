import "server-only";
import { PRODUCT_SELECT, defaultAlt, type ProductRow } from "@/lib/products";
import { decimalToGrosze } from "@/lib/format";
import { PRODUCT_IMAGES_BUCKET, publicImageUrl } from "@/lib/supabase/env";
import type { ProductStatus, ProductType } from "@/lib/types";
import { requireAdmin } from "./auth";
import { productIdSchema } from "./schemas";

/**
 * ADMIN DATA ACCESS. Uses the logged-in admin's cookie session, so Row Level
 * Security decides what can be read (admins see hidden products too).
 * Every function calls requireAdmin() itself: callers cannot skip the guard.
 */

export type AdminImage = { id: string; path: string; url: string | null; alt: string | null };

export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  type: ProductType;
  priceGrosze: number;
  vintedUrl: string;
  status: ProductStatus;
  statusBeforeHidden: ProductStatus | null;
  yarn: string | null;
  size: string | null;
  hours: number | null;
  colour: string | null;
  description: string | null;
  images: AdminImage[];
};

function rowToAdmin(row: ProductRow): AdminProduct {
  const images = (row.product_images ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((im) => ({
      id: im.id,
      path: im.storage_path,
      url: publicImageUrl(im.storage_path),
      alt: im.alt_text,
    }));
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    type: row.type,
    priceGrosze: decimalToGrosze(row.price_pln),
    vintedUrl: row.vinted_url,
    status: row.status,
    statusBeforeHidden: row.status_before_hidden,
    yarn: row.yarn,
    size: row.size,
    hours: row.hours === null ? null : Number(row.hours),
    colour: row.colour,
    description: row.description,
    images,
  };
}

export type AdminListResult = { products: AdminProduct[]; error: boolean };

export async function listAdminProducts(): Promise<AdminListResult> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(500);
  if (error || !data) {
    console.error("[admin] list failed", error?.message);
    return { products: [], error: true };
  }
  return { products: (data as ProductRow[]).map(rowToAdmin), error: false };
}

/** null = not found (or id is not a valid id). */
export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  const { supabase } = await requireAdmin();
  const parsed = productIdSchema.safeParse(id);
  if (!parsed.success) return null;
  const { data, error } = await supabase.from("products").select(PRODUCT_SELECT).eq("id", parsed.data).maybeSingle();
  if (error) {
    console.error("[admin] read failed", error.message);
    return null;
  }
  return data ? rowToAdmin(data as ProductRow) : null;
}

export { PRODUCT_IMAGES_BUCKET, defaultAlt };
