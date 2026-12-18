/**
 * Open-redirect guard for `?next=` parameters (login, e-mail links).
 * Only relative paths inside the admin are allowed: "/admin", "/admin/…".
 * Anything else (absolute URLs, "//evil.com", "/\evil.com", "/administrator",
 * encoded tricks, control characters) falls back to "/admin".
 */
export const ADMIN_HOME = "/admin";

export function safeAdminNext(next: string | null | undefined, fallback: string = ADMIN_HOME): string {
  if (typeof next !== "string" || next.length === 0 || next.length > 300) return fallback;
  // No backslashes, control chars or whitespace (browsers normalise "\" to "/").
  if (/[\\\s\u0000-\u001f\u007f]/.test(next)) return fallback;
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  let decoded: string;
  try {
    decoded = decodeURIComponent(next);
  } catch {
    return fallback;
  }
  if (decoded.startsWith("//") || /[\\\u0000-\u001f]/.test(decoded)) return fallback;
  // Resolve against a dummy origin: must stay on it, and land under /admin.
  let url: URL;
  try {
    url = new URL(next, "https://panel.invalid");
  } catch {
    return fallback;
  }
  if (url.origin !== "https://panel.invalid") return fallback;
  if (url.pathname !== "/admin" && !url.pathname.startsWith("/admin/")) return fallback;
  if (url.pathname.includes("/..") || url.pathname.includes("/./")) return fallback;
  return `${url.pathname}${url.search}`;
}
