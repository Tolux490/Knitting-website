import type { Metadata, Viewport } from "next";
import { Brygada_1918, Hanken_Grotesk, Kalam } from "next/font/google";
import { siteConfig } from "@/config/site";
import "./globals.css";

/*
 * Fonts are downloaded at build time and self-hosted by next/font (no request
 * to Google from the visitor's browser, no layout shift thanks to size-adjusted
 * fallbacks). latin-ext subset = full Polish set: ą ć ę ł ń ó ś ź ż.
 */
const brygada = Brygada_1918({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-brygada",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-hanken",
});

/*
 * HANDWRITING PLACEHOLDER. The brief asked for Gaegu, but Gaegu has no Polish
 * glyphs at all (ą ć ę ł ń ó ś ź ż are all missing, verified with fontTools),
 * so labels like "gotowe od ręki" would fall back to another font mid-word.
 * Kalam is a pen handwriting font with the full Polish set.
 * Sister's own handwriting font (Calligraphr) replaces this later: swap the
 * import here and nothing else changes (components use var(--font-hand)).
 */
const kalam = Kalam({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-kalam",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: `${siteConfig.shopName} · czapki i szaliki robione ręcznie`,
    template: `%s · ${siteConfig.shopName}`,
  },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  themeColor: "#FBF8F4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl" className={`${brygada.variable} ${hanken.variable} ${kalam.variable}`}>
      <body>{children}</body>
    </html>
  );
}
