/**
 * CENTRAL SITE CONFIG
 * ---------------------------------------------------------------
 * One place for everything mum / Antoni may need to change.
 * Values in [square brackets] or `null` are placeholders until mum
 * confirms them. Components render `null` values as a visible
 * "[do uzupełnienia]" note instead of a broken link.
 */

export type Swatch = {
  /** Polish colour name shown to visitors */
  name: string;
  /** Hex used to paint the yarn ball. Pick from a daylight photo of the real skein. */
  hex: string;
  /** true = example colour, not yet confirmed by mum (shows "przykład") */
  example: boolean;
};

export type Review = {
  /** Copied word for word from Vinted. Never edited, never invented. */
  text: string;
  /** Buyer's Vinted name shortened, e.g. "Kasia M." */
  buyer: string;
  /** Optional date as shown on Vinted, e.g. "listopad 2026" */
  date?: string;
};

export const siteConfig = {
  /** Shop name. One change here updates header, footer, meta, legal pages. */
  shopName: "[Nazwa sklepu]",
  /** true once mum has confirmed the name; enables Organization structured data. */
  shopNameConfirmed: false,
  tagline: "Czapki i szaliki robione ręcznie w Polsce.",
  description:
    "Czapki i szaliki robione ręcznie, oczko po oczku. Każda rzecz powstaje w całości w rękach mamy, przy jednym stole. Kupujesz bezpiecznie przez Vinted.",
  /** Production URL, used for canonical links, sitemap and Open Graph. */
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "pl_PL",

  contact: {
    /** Full https URL to mum's Vinted profile, e.g. https://www.vinted.pl/member/123-nazwa */
    vintedProfileUrl: "https://www.vinted.pl/member/309208195-asklos" as string | null,
    /** Instagram handle without @, e.g. "nazwa.sklepu" */
    instagramHandle: null as string | null,
    /** Contact e-mail. No phone number anywhere, by design. */
    email: null as string | null,
  },

  /** Hours of work per hat, shown in the hero. null = shows "[X]" + przykład. */
  hoursPerHat: null as number | null,

  /** How many days a sold piece stays visible with the stamp. */
  soldVisibleDays: 30,
  /** Max product tags on the homepage before the "see all on Vinted" link. */
  homepageProductLimit: 9,

  /**
   * Custom-order colours. The first five are mum's palette (from her yarn),
   * the rest are example yarn colours. ALL are marked example until mum confirms
   * she can really make them. Edit freely.
   */
  swatches: [
    { name: "morski", hex: "#2B87A8", example: true },
    { name: "głęboki morski", hex: "#1C6580", example: true },
    { name: "błękit", hex: "#BFE0EA", example: true },
    { name: "len", hex: "#E6D7C3", example: true },
    { name: "cynamon", hex: "#8A5A4E", example: true },
    { name: "jarzębina", hex: "#9A3A2E", example: true },
    { name: "butelkowa zieleń", hex: "#2F4A3A", example: true },
    { name: "musztarda", hex: "#C9A23A", example: true },
    { name: "grafit", hex: "#4A4D52", example: true },
    { name: "ecru", hex: "#F1EADB", example: true },
  ] satisfies Swatch[],

  /**
   * Real Vinted reviews. The section stays hidden until there are at least 3.
   * Copy word for word, shorten the buyer name, no screenshots with personal data.
   */
  reviews: [] as Review[],
  minReviewsToShow: 3,

  /** Legal placeholders. Never invent company data. */
  legal: {
    ownerName: "[imię i nazwisko sprzedającej]",
    address: "[adres do korespondencji]",
    nip: null as string | null,
    lastUpdated: "[data]",
  },
} as const;

/**
 * Asset paths. Drop real files at these paths and rebuild: the site
 * picks them up automatically (see scripts/generate-asset-manifest.mjs).
 * Missing files render as intentional placeholders.
 */
export const assetPaths = {
  sister: {
    logo: "/assets/sister/logo.svg",
    hatLine: "/assets/sister/hat-line.svg",
    soldStamp: "/assets/sister/sold-stamp.svg",
    stitchDivider: "/assets/sister/stitch-divider.svg",
    icons: {
      hat: "/assets/sister/icons/hat.svg",
      scarf: "/assets/sister/icons/scarf.svg",
      yarn: "/assets/sister/icons/yarn.svg",
      parcel: "/assets/sister/icons/parcel.svg",
    },
  },
  /** F1–F8 from the blueprint shot list. */
  photos: {
    heroHands: "/assets/photos/hero-hands.jpg", // F1
    mumAtTable: "/assets/photos/mum-at-table.jpg", // F2
    yarnColours: "/assets/photos/yarn-colours.jpg", // F4
    yarnCloseup: "/assets/photos/yarn-closeup.jpg", // F5
    parcel: "/assets/photos/parcel.jpg", // F6
    ogImage: "/assets/photos/og-image.jpg",
  },
} as const;

export type SiteConfig = typeof siteConfig;
