import type { MetadataRoute } from "next";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { absoluteUrl } from "@/lib/seo";

/**
 * robots.txt
 * Demo mode (no Supabase env = example products): keep every crawler out.
 * Live: index the public site, never the admin panel or auth callbacks.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isSupabaseConfigured()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/auth"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
