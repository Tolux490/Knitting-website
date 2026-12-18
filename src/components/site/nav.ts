import { siteConfig } from "@/config/site";

/**
 * Main navigation. Links are "/#anchor" so they also work from the legal
 * pages (/regulamin, /polityka-prywatnosci), which reuse the same header.
 */
export const navLinks = [
  { href: "/#dostepne", label: "Dostępne" },
  { href: "/#na-zamowienie", label: "Na zamówienie" },
  { href: "/#o-mamie", label: "O mamie" },
  { href: "/#pielegnacja", label: "Pielęgnacja" },
  { href: "/#kontakt", label: "Kontakt" },
] as const;

/**
 * "Zobacz na Vinted": mum's profile when it is set in siteConfig, otherwise
 * the contact section, with a title explaining the profile link comes soon.
 */
export function vintedProfileLink() {
  const url = siteConfig.contact.vintedProfileUrl;
  return url
    ? { href: url, external: true as const, title: undefined }
    : { href: "/#kontakt", external: false as const, title: "Link do profilu Vinted pojawi się wkrótce" };
}
