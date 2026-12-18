/**
 * Builds the Polish custom-order message. Pure functions: no sending,
 * no storage. The visitor sends it from their own mail or Instagram.
 */
export type OrderType = "czapka" | "szalik" | "komplet";

export const orderTypes: { value: OrderType; label: string; accusative: string }[] = [
  { value: "czapka", label: "Czapka", accusative: "czapkę" },
  { value: "szalik", label: "Szalik", accusative: "szalik" },
  { value: "komplet", label: "Komplet", accusative: "komplet (czapkę i szalik)" },
];

export type OrderDraft = {
  type: OrderType | null;
  colour: string | null;
  size: string;
  message: string;
};

export function isDraftValid(d: OrderDraft): boolean {
  return d.type !== null || d.message.trim().length > 0;
}

export function buildOrderMessage(d: OrderDraft): string {
  const lines: string[] = ["Dzień dobry!", ""];
  const type = orderTypes.find((t) => t.value === d.type);
  if (type) lines.push(`Chcę zamówić: ${type.accusative}.`);
  lines.push(`Kolor: ${d.colour ?? "do ustalenia"}.`);
  const size = d.size.trim();
  if (size) lines.push(`Rozmiar: ${size.replace(/[.\s]+$/, "")}.`);
  const message = d.message.trim();
  if (message) lines.push("", message);
  lines.push("", "Pozdrawiam");
  return lines.join("\n");
}

export function buildOrderSubject(d: OrderDraft): string {
  const type = orderTypes.find((t) => t.value === d.type);
  if (!type) return "Rzecz na zamówienie";
  return `Zamówienie: ${type.label.toLowerCase()}${d.colour ? `, kolor ${d.colour}` : ""}`;
}

export function buildMailto(email: string, d: OrderDraft): string {
  // CRLF line breaks are what mail clients expect inside a mailto body.
  const body = buildOrderMessage(d).replace(/\n/g, "\r\n");
  return `mailto:${email}?subject=${encodeURIComponent(buildOrderSubject(d))}&body=${encodeURIComponent(body)}`;
}

/** Finds a swatch for a free-text colour from a product ("Czapka, butelkowa zieleń"). */
export function matchSwatchIndex(swatchNames: readonly string[], colour: string | null): number | null {
  if (!colour) return null;
  const c = colour.trim().toLocaleLowerCase("pl");
  if (!c) return null;
  const exact = swatchNames.findIndex((n) => n.toLocaleLowerCase("pl") === c);
  if (exact >= 0) return exact;
  // Longest name contained in the colour text wins ("głęboki morski" before "morski").
  let best: number | null = null;
  swatchNames.forEach((n, i) => {
    const name = n.toLocaleLowerCase("pl");
    if (c.includes(name) && (best === null || name.length > swatchNames[best].length)) best = i;
  });
  return best;
}

/** Copies text; falls back to a hidden textarea for older browsers. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
