import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

/**
 * sitemap.xml. V1 has no product pages (products link straight to Vinted),
 * so only the homepage and the two legal pages are listed.
 * No lastModified: a build-time date would claim changes that did not happen.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/polityka-prywatnosci"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/regulamin"), changeFrequency: "yearly", priority: 0.2 },
  ];
}
