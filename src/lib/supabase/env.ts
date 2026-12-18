/**
 * Supabase environment detection.
 * If the public URL or anon key is missing, the site runs in DEMO MODE:
 * public pages show example products labelled "przykład", /admin shows setup help.
 */
export type SupabasePublicEnv = { url: string; anonKey: string };

export function getSupabaseEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  if (!/^https?:\/\//.test(url)) return null;
  return { url: url.replace(/\/$/, ""), anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

export const PRODUCT_IMAGES_BUCKET = "product-images";

/** Public URL of an object in the product images bucket. */
export function publicImageUrl(storagePath: string): string | null {
  const env = getSupabaseEnv();
  if (!env) return null;
  return `${env.url}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${storagePath
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}
