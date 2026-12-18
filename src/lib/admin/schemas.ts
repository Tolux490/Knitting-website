/**
 * ADMIN VALIDATION (shared by the browser form and the server actions).
 *
 * The client runs these schemas for instant, friendly feedback; the server
 * runs THE SAME schemas again on every request and never trusts the client.
 * Messages are plain Polish for mum, no technical words.
 *
 * Nothing here escapes HTML: values are stored as plain text and React
 * escapes them on render. We never use dangerouslySetInnerHTML.
 */
import { z } from "zod";
import { parsePriceToGrosze } from "@/lib/format";
import type { ProductStatus, ProductType } from "@/lib/types";

export const PRODUCT_TYPES = ["hat", "scarf", "set"] as const satisfies readonly ProductType[];
export const PRODUCT_STATUSES = ["available", "custom", "sold", "hidden"] as const satisfies readonly ProductStatus[];

export const MAX_PHOTOS = 3;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MIN_PASSWORD_LENGTH = 12;

export const LIMITS = {
  name: 80,
  yarn: 120,
  size: 60,
  colour: 40,
  description: 600,
  alt: 200,
  hours: 500,
} as const;

/** Storage path of a product photo: products/<uuid>.<ext>. Anything else is refused. */
export const STORAGE_PATH_RE =
  /^products\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$/;

export function isValidStoragePath(path: unknown): path is string {
  return typeof path === "string" && path.startsWith("products/") && STORAGE_PATH_RE.test(path);
}

export const productIdSchema = z.uuid({ error: "Nie znaleziono tego produktu." });

/* ------------------------------------------------------------------ helpers */

/** "2,5" / "2.5" / "12" → number with max one decimal, or null when invalid. */
export function parseHours(input: string): number | null {
  const cleaned = input.replace(/[\s\u00a0]/g, "").replace(/(godz\.?|h)$/i, "");
  const m = /^(\d{1,3})(?:[.,](\d))?$/.exec(cleaned);
  if (!m) return null;
  const value = Number(m[1]) + (m[2] ? Number(m[2]) / 10 : 0);
  if (!(value > 0) || value > LIMITS.hours) return null;
  return value;
}

/**
 * True when the link points to Vinted: vinted.pl, vinted.com, vinted.fr,
 * vinted.co.uk… and their subdomains (www., m.). Pure string check: we never
 * fetch or scrape the link.
 */
export function isVintedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return /(^|\.)vinted\.(pl|com|[a-z]{2}|co\.uk|com\.[a-z]{2})$/.test(host);
}

/** Parses a typed link; returns the URL only for https. */
export function parseHttpsUrl(input: string): URL | null {
  try {
    const url = new URL(input.trim());
    if (url.protocol !== "https:") return null;
    if (!url.hostname || url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

/** Is this an https link to a non-Vinted site (needs mum's confirmation)? */
export function vintedLinkNeedsConfirmation(input: string): boolean {
  const url = parseHttpsUrl(input);
  return url !== null && !isVintedHost(url.hostname);
}

const optionalText = (max: number, tooLong: string) =>
  z
    .string()
    .max(max * 4) // hard cap before trimming (defence against huge payloads)
    .transform((v) => v.trim())
    .pipe(z.string().max(max, { error: tooLong }))
    .transform((v) => (v === "" ? null : v));

/* ------------------------------------------------------------ product form */

export const productImageInputSchema = z.object({
  path: z.string().refine(isValidStoragePath, { error: "To zdjęcie się nie wgrało. Usuń je i dodaj jeszcze raz." }),
});

export const productInputSchema = z
  .object({
    /** Present when editing. */
    id: productIdSchema.optional(),
    name: z
      .string()
      .max(LIMITS.name * 4)
      .transform((v) => v.trim().replace(/\s+/g, " "))
      .pipe(
        z
          .string()
          .min(1, { error: "Wpisz nazwę, np. Czapka z pomponem." })
          .min(2, { error: "Nazwa jest za krótka." })
          .max(LIMITS.name, { error: `Nazwa jest za długa (najwyżej ${LIMITS.name} znaków).` }),
      ),
    price: z
      .string()
      .max(40)
      .transform((v, ctx) => {
        const grosze = parsePriceToGrosze(v);
        if (grosze === null) {
          ctx.addIssue({ code: "custom", message: "Wpisz cenę, np. 149 albo 149,50." });
          return z.NEVER;
        }
        return grosze;
      }),
    type: z.enum(PRODUCT_TYPES, { error: "Wybierz rodzaj: czapka, szalik albo zestaw." }),
    vintedUrl: z
      .string()
      .max(2000, { error: "Ten link jest za długi." })
      .transform((v, ctx) => {
        const trimmed = v.trim();
        if (trimmed === "") {
          ctx.addIssue({ code: "custom", message: "Brakuje linku do Vinted." });
          return z.NEVER;
        }
        const url = parseHttpsUrl(trimmed);
        if (!url) {
          ctx.addIssue({
            code: "custom",
            message: "To nie wygląda na link. Skopiuj cały link z aplikacji Vinted (zaczyna się od https://).",
          });
          return z.NEVER;
        }
        return url.toString();
      }),
    /** Mum ticked "Tak, ten link jest dobry" for a non-Vinted address. */
    vintedConfirmed: z.boolean().default(false),
    status: z.enum(PRODUCT_STATUSES, { error: "Wybierz, czy rzecz jest gotowa, na zamówienie, sprzedana czy ukryta." }),
    yarn: optionalText(LIMITS.yarn, `Za długo (najwyżej ${LIMITS.yarn} znaków).`),
    size: optionalText(LIMITS.size, `Za długo (najwyżej ${LIMITS.size} znaków).`),
    colour: optionalText(LIMITS.colour, `Za długo (najwyżej ${LIMITS.colour} znaków).`),
    description: optionalText(LIMITS.description, `Opis jest za długi (najwyżej ${LIMITS.description} znaków).`),
    altText: optionalText(LIMITS.alt, `Za długo (najwyżej ${LIMITS.alt} znaków).`),
    hours: z
      .string()
      .max(20)
      .transform((v, ctx) => {
        if (v.trim() === "") return null;
        const h = parseHours(v);
        if (h === null) {
          ctx.addIssue({ code: "custom", message: "Wpisz liczbę godzin, np. 8 albo 2,5." });
          return z.NEVER;
        }
        return h;
      }),
    images: z
      .array(productImageInputSchema)
      .max(MAX_PHOTOS, { error: `Najwyżej ${MAX_PHOTOS} zdjęcia.` })
      .min(1, { error: "Dodaj przynajmniej jedno zdjęcie." }),
  })
  .superRefine((data, ctx) => {
    if (vintedLinkNeedsConfirmation(data.vintedUrl) && !data.vintedConfirmed) {
      ctx.addIssue({
        code: "custom",
        path: ["vintedConfirmed"],
        message: "Ten link nie wygląda na link do Vinted. Sprawdź go albo zaznacz, że jest dobry.",
      });
    }
    const paths = data.images.map((i) => i.path);
    if (new Set(paths).size !== paths.length) {
      ctx.addIssue({ code: "custom", path: ["images"], message: "To samo zdjęcie jest dodane dwa razy." });
    }
  });

/** What the browser sends (all strings, like the inputs). */
export type ProductInput = z.input<typeof productInputSchema>;
/** What the server works with after validation. */
export type ProductParsed = z.output<typeof productInputSchema>;

export type ProductField = keyof ProductInput;
export type FieldErrors = Partial<Record<ProductField, string>>;

/** First Polish message per top-level field. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out as FieldErrors;
}

/* -------------------------------------------------------------- auth forms */

export const emailSchema = z
  .string()
  .max(320)
  .transform((v) => v.trim().toLowerCase())
  .pipe(z.email({ error: "Wpisz adres e-mail, np. mama@example.com." }));

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: "Wpisz hasło." }).max(200),
});

export const newPasswordSchema = z
  .object({
    password: z
      .string()
      .max(200, { error: "Hasło jest za długie." })
      .min(MIN_PASSWORD_LENGTH, { error: `Hasło musi mieć przynajmniej ${MIN_PASSWORD_LENGTH} znaków.` }),
    repeat: z.string().max(200),
  })
  .refine((d) => d.password === d.repeat, { path: ["repeat"], error: "Hasła nie są takie same. Wpisz je jeszcze raz." });
