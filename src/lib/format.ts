/** Formatting + money helpers. Money is always integer grosze, never floats. */

/** "149 zł" for whole złoty, "149,50 zł" otherwise. Uses a non-breaking space. */
export function formatPrice(grosze: number): string {
  const zl = Math.floor(grosze / 100);
  const gr = grosze % 100;
  const zlText = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0, useGrouping: true }).format(zl);
  return gr === 0 ? `${zlText}\u00a0zł` : `${zlText},${String(gr).padStart(2, "0")}\u00a0zł`;
}

/**
 * Parse a price typed by mum: "149", "149,5", "149,50", "149.50", "1 200".
 * Returns grosze or null when invalid. Pure string maths, no float rounding bugs.
 */
export function parsePriceToGrosze(input: string): number | null {
  const cleaned = input.replace(/[\s\u00a0]/g, "").replace(/zł$/i, "");
  const m = /^(\d{1,5})(?:[.,](\d{1,2}))?$/.exec(cleaned);
  if (!m) return null;
  const zl = Number(m[1]);
  const gr = m[2] ? Number(m[2].padEnd(2, "0")) : 0;
  const total = zl * 100 + gr;
  return total > 0 ? total : null;
}

/** Grosze → "149.50" string for the numeric(10,2) column. */
export function groszeToDecimalString(grosze: number): string {
  return `${Math.floor(grosze / 100)}.${String(grosze % 100).padStart(2, "0")}`;
}

/** numeric from Postgres (number or string) → grosze, safely. */
export function decimalToGrosze(value: number | string): number {
  const s = typeof value === "number" ? value.toFixed(2) : value;
  const [zl, gr = "0"] = s.split(".");
  return Number(zl) * 100 + Number(gr.padEnd(2, "0").slice(0, 2));
}

/** Hours like 8 → "około 8 godzin", 1 → "około 1 godziny", 2,5 → "około 2,5 godziny". */
export function formatHours(hours: number): string {
  const text = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 1 }).format(hours);
  if (!Number.isInteger(hours)) return `około ${text} godziny`;
  if (hours === 1) return "około 1 godziny";
  const lastTwo = hours % 100;
  const last = hours % 10;
  const few = last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14);
  return `około ${text} ${few ? "godziny" : "godzin"}`;
}

/** URL-safe slug from a Polish product name. */
export function slugify(input: string): string {
  const map: Record<string, string> = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };
  return input
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (c) => map[c] ?? c)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
