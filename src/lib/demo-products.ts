import type { PublicProduct } from "./types";

/**
 * DEMO DATA. Shown only when Supabase is not configured.
 * Everything here is an example ("przykład"): names, prices, yarn, sizes, hours.
 * Photos are placeholders (url: null). Delete-free: as soon as Supabase env vars
 * exist, the site reads mum's real products instead and ignores this file.
 */
const img = (id: string, alt: string) => [
  { id: `${id}-1`, url: null, alt, sortOrder: 0 },
  { id: `${id}-2`, url: null, alt: `${alt}, zbliżenie oczek`, sortOrder: 1 },
];

const base = {
  vintedUrl: "https://www.vinted.pl/",
  description: null,
  soldAt: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  isExample: true,
} as const;

export const demoProducts: PublicProduct[] = [
  {
    ...base,
    id: "demo-1",
    name: "Puchata czapka z moheru, morska",
    slug: "puchata-czapka-z-moheru-morska",
    type: "hat",
    priceGrosze: 14900,
    status: "available",
    yarn: "moher z merino i poliamidem",
    size: "uniwersalny",
    hours: 8,
    colour: "morski",
    sortOrder: 1,
    images: img("demo-1", "Puchata czapka z moheru w kolorze morskim, przykład"),
  },
  {
    ...base,
    id: "demo-2",
    name: "Szalik w prążek, butelkowa zieleń",
    slug: "szalik-w-prazek-butelkowa-zielen",
    type: "scarf",
    priceGrosze: 18900,
    status: "available",
    yarn: "wełna z alpaką",
    size: "180 × 25 cm",
    hours: 14,
    colour: "butelkowa zieleń",
    sortOrder: 2,
    images: img("demo-2", "Szalik w prążek, butelkowa zieleń, przykład"),
  },
  {
    ...base,
    id: "demo-3",
    name: "Komplet: czapka i szalik, musztarda",
    slug: "komplet-czapka-i-szalik-musztarda",
    type: "set",
    priceGrosze: 29900,
    status: "available",
    yarn: "merino",
    size: "czapka 54–58 cm, szalik 170 cm",
    hours: 22,
    colour: "musztarda",
    sortOrder: 3,
    images: img("demo-3", "Komplet czapka i szalik w kolorze musztardowym, przykład"),
  },
  {
    ...base,
    id: "demo-4",
    name: "Czapka z wywinięciem, cynamon",
    slug: "czapka-z-wywinieciem-cynamon",
    type: "hat",
    priceGrosze: 13900,
    status: "custom",
    yarn: "wełna merino",
    size: "na wymiar",
    hours: 7,
    colour: "cynamon",
    sortOrder: 4,
    images: img("demo-4", "Czapka z wywinięciem w kolorze cynamonowym, przykład"),
  },
  {
    ...base,
    id: "demo-5",
    name: "Długi szalik, ecru",
    slug: "dlugi-szalik-ecru",
    type: "scarf",
    priceGrosze: 19950,
    status: "available",
    yarn: null,
    size: "200 × 22 cm",
    hours: null,
    colour: "ecru",
    sortOrder: 5,
    images: img("demo-5", "Długi szalik w kolorze ecru, przykład"),
  },
  {
    ...base,
    id: "demo-6",
    name: "Czapka beanie, grafit",
    slug: "czapka-beanie-grafit",
    type: "hat",
    priceGrosze: 12900,
    status: "sold",
    soldAt: "2026-12-10T10:00:00.000Z",
    yarn: "moher z merino i poliamidem",
    size: "54–56 cm",
    hours: 6,
    colour: "grafit",
    sortOrder: 6,
    images: img("demo-6", "Czapka beanie w kolorze grafitowym, przykład"),
  },
];
