/**
 * Custom-order inquiry: validation shared by the browser (instant feedback)
 * and the server action (the check that counts). Pure: no I/O here.
 */
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { orderTypes, type OrderType } from "@/components/site/custom-order/message";

export const INQUIRY_LIMITS = {
  name: 80,
  contact: 120,
  size: 60,
  message: 2000,
} as const;

export type Contact = { kind: "email"; value: string } | { kind: "phone"; value: string };

const emailSchema = z.email();

/** Reads "E-mail lub telefon". Returns null when it is neither. */
export function parseContact(raw: string): Contact | null {
  const value = raw.trim();
  if (!value || value.length > INQUIRY_LIMITS.contact) return null;
  if (value.includes("@")) {
    const lower = value.toLowerCase();
    return emailSchema.safeParse(lower).success ? { kind: "email", value: lower } : null;
  }
  // Phone: digits with optional +, spaces, dashes, dots or brackets; 9 to 15 digits.
  if (!/^\+?[\d\s\-().]+$/.test(value)) return null;
  const digits = value.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15) return null;
  return { kind: "phone", value: (value.startsWith("+") ? "+" : "") + digits };
}

/** Drops control characters (keeps line breaks and tabs) and normalises line endings. */
export function cleanText(raw: string, max: number): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g, "")
    .trim()
    .slice(0, max);
}

/** Single-line field: no line breaks at all. */
function cleanLine(raw: string, max: number): string {
  return cleanText(raw, max).replace(/\s+/g, " ");
}

const typeValues = orderTypes.map((t) => t.value) as [OrderType, ...OrderType[]];
const swatchNames = siteConfig.swatches.map((s) => s.name);

export const inquirySchema = z
  .object({
    type: z.enum(typeValues).nullable(),
    colour: z
      .string()
      .nullable()
      .refine((c) => c === null || swatchNames.includes(c), "Nieznany kolor."),
    size: z.string().max(INQUIRY_LIMITS.size * 2).transform((s) => cleanLine(s, INQUIRY_LIMITS.size)),
    message: z.string().max(INQUIRY_LIMITS.message * 2).transform((s) => cleanText(s, INQUIRY_LIMITS.message)),
    name: z.string().max(INQUIRY_LIMITS.name * 2).transform((s) => cleanLine(s, INQUIRY_LIMITS.name)),
    contact: z.string().max(INQUIRY_LIMITS.contact * 2),
    /** Honeypot: hidden from people, bots tend to fill it. */
    website: z.string().max(500).optional(),
  })
  .strict();

export type InquiryInput = z.input<typeof inquirySchema>;

export type InquiryFieldErrors = Partial<Record<"contact" | "message", string>>;

export const INQUIRY_MESSAGES = {
  contact: "Wpisz e-mail albo numer telefonu, żebym mogła odpisać.",
  message: "Wybierz, co chcesz zamówić, albo napisz kilka słów w wiadomości.",
} as const;

/** Field checks people can fix. Same rules in the browser and on the server. */
export function checkInquiry(d: { type: OrderType | null; message: string; contact: string }): InquiryFieldErrors {
  const errors: InquiryFieldErrors = {};
  if (d.type === null && d.message.trim().length === 0) errors.message = INQUIRY_MESSAGES.message;
  if (!parseContact(d.contact)) errors.contact = INQUIRY_MESSAGES.contact;
  return errors;
}

/** Subject built only from fixed values (type list, swatch names): nothing typed by the visitor. */
export function inquirySubject(type: OrderType | null, colour: string | null): string {
  const t = orderTypes.find((o) => o.value === type);
  const what = t ? t.label.toLowerCase() : "rzecz na zamówienie";
  return `Zapytanie ze strony: ${what}${colour ? `, kolor ${colour}` : ""}`;
}

/** Plain-text e-mail body. Plain text only, so nothing the visitor types can become HTML. */
export function inquiryBody(d: {
  type: OrderType | null;
  colour: string | null;
  size: string;
  message: string;
  name: string;
  contact: Contact;
}): string {
  const t = orderTypes.find((o) => o.value === d.type);
  const lines = [
    "Nowe zapytanie ze strony.",
    "",
    `${d.contact.kind === "email" ? "E-mail" : "Telefon"}: ${d.contact.value}`,
  ];
  if (d.name) lines.push(`Imię: ${d.name}`);
  lines.push(`Co: ${t ? t.label.toLowerCase() : "nie wybrano"}`);
  lines.push(`Kolor: ${d.colour ?? "do ustalenia"}`);
  if (d.size) lines.push(`Rozmiar: ${d.size}`);
  if (d.message) lines.push("", "Wiadomość:", d.message);
  lines.push(
    "",
    "—",
    d.contact.kind === "email"
      ? "Żeby odpisać, kliknij „Odpowiedz”: odpowiedź pójdzie prosto do tej osoby."
      : "Ta osoba zostawiła numer telefonu: zadzwoń albo napisz SMS.",
  );
  return lines.join("\n");
}
