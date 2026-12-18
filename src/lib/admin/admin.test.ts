import { describe, expect, it } from "vitest";
import { detectImageKind, isAcceptedImage } from "./image-bytes";
import { safeAdminNext } from "./redirects";
import {
  isValidStoragePath,
  isVintedHost,
  newPasswordSchema,
  parseHours,
  productInputSchema,
  vintedLinkNeedsConfirmation,
  type ProductInput,
} from "./schemas";
import { __resetRateLimits, canTryLogin, recordFailedLogin } from "./rate-limit";

const UUID = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";
const base: ProductInput = {
  name: "Czapka z pomponem",
  price: "149",
  type: "hat",
  vintedUrl: "https://www.vinted.pl/items/123456-czapka",
  vintedConfirmed: false,
  status: "available",
  yarn: "",
  size: "",
  hours: "",
  colour: "",
  description: "",
  altText: "",
  images: [{ path: `products/${UUID}.webp` }],
};
const parse = (patch: Partial<ProductInput>) => productInputSchema.safeParse({ ...base, ...patch });
const errorFor = (patch: Partial<ProductInput>, field: string) => {
  const r = parse(patch);
  return r.success ? undefined : r.error.issues.find((i) => i.path[0] === field)?.message;
};

describe("price", () => {
  it.each([
    ["149", 14900],
    ["149,50", 14950],
    ["149.5", 14950],
    ["1 200", 120000],
    ["0,50", 50],
  ])("accepts %s", (price, grosze) => {
    const r = parse({ price });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.price).toBe(grosze);
  });
  it.each(["0", "-5", "abc", "", "149,555", "1e3"])("rejects %j with a Polish message", (price) => {
    expect(errorFor({ price }, "price")).toBe("Wpisz cenę, np. 149 albo 149,50.");
  });
});

describe("vinted link", () => {
  it("requires a link", () => {
    expect(errorFor({ vintedUrl: "  " }, "vintedUrl")).toBe("Brakuje linku do Vinted.");
  });
  it("accepts https vinted links", () => {
    expect(parse({ vintedUrl: "https://www.vinted.pl/items/1" }).success).toBe(true);
    expect(parse({ vintedUrl: "https://vinted.com/items/1" }).success).toBe(true);
  });
  it.each(["http://www.vinted.pl/items/1", "javascript:alert(1)", "data:text/html,hi", "vinted.pl/items/1", "ftp://vinted.pl"])(
    "rejects %s",
    (vintedUrl) => {
      expect(errorFor({ vintedUrl }, "vintedUrl")).toBeDefined();
    },
  );
  it("flags non-vinted hosts and requires confirmation", () => {
    expect(vintedLinkNeedsConfirmation("https://evil.example.com/vinted.pl")).toBe(true);
    expect(vintedLinkNeedsConfirmation("https://vinted.pl.evil.com/x")).toBe(true);
    expect(errorFor({ vintedUrl: "https://example.com/x" }, "vintedConfirmed")).toMatch(/nie wygląda na link do Vinted/);
    expect(parse({ vintedUrl: "https://example.com/x", vintedConfirmed: true }).success).toBe(true);
  });
  it("knows vinted hosts", () => {
    for (const h of ["vinted.pl", "www.vinted.pl", "vinted.com", "www.vinted.fr", "www.vinted.co.uk", "m.vinted.de"]) {
      expect(isVintedHost(h)).toBe(true);
    }
    for (const h of ["notvinted.pl", "vinted.pl.evil.com", "evil.com", "vinted.example"]) {
      expect(isVintedHost(h)).toBe(false);
    }
  });
});

describe("name and text fields", () => {
  it("requires a name", () => {
    expect(errorFor({ name: "   " }, "name")).toMatch(/Wpisz nazwę/);
  });
  it("limits name length", () => {
    expect(errorFor({ name: "a".repeat(81) }, "name")).toMatch(/za długa/);
    expect(parse({ name: "a".repeat(80) }).success).toBe(true);
  });
  it("keeps script tags as plain text (React escapes on render)", () => {
    const r = parse({ name: "<script>alert(1)</script>", description: "<img src=x onerror=alert(1)>" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.name).toBe("<script>alert(1)</script>");
      expect(r.data.description).toBe("<img src=x onerror=alert(1)>");
    }
  });
  it("turns empty optional fields into null and limits them", () => {
    const r = parse({ yarn: "  " });
    expect(r.success && r.data.yarn).toBe(null);
    expect(errorFor({ description: "x".repeat(601) }, "description")).toBeDefined();
    expect(errorFor({ colour: "x".repeat(41) }, "colour")).toBeDefined();
  });
  it("parses hours with a Polish comma", () => {
    expect(parseHours("2,5")).toBe(2.5);
    expect(parseHours("8")).toBe(8);
    expect(parseHours("0")).toBe(null);
    expect(parseHours("501")).toBe(null);
    expect(errorFor({ hours: "dużo" }, "hours")).toMatch(/liczbę godzin/);
  });
  it("rejects unknown type / status", () => {
    expect(parse({ type: "sock" as never }).success).toBe(false);
    expect(parse({ status: "deleted" as never }).success).toBe(false);
  });
  it("validates the product id", () => {
    expect(parse({ id: UUID }).success).toBe(true);
    expect(parse({ id: "1 or 1=1" }).success).toBe(false);
  });
});

describe("photos", () => {
  it("needs 1 to 3 photos", () => {
    expect(errorFor({ images: [] }, "images")).toBe("Dodaj przynajmniej jedno zdjęcie.");
    const four = [1, 2, 3, 4].map((n) => ({ path: `products/3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4${n}.webp` }));
    expect(errorFor({ images: four }, "images")).toBeDefined();
  });
  it("only allows our storage paths", () => {
    expect(isValidStoragePath(`products/${UUID}.webp`)).toBe(true);
    expect(isValidStoragePath(`products/${UUID}.jpg`)).toBe(true);
    for (const bad of [`../products/${UUID}.webp`, `other/${UUID}.webp`, `products/${UUID}.svg`, `products/x.webp`, `products/${UUID}.webp/../a`]) {
      expect(isValidStoragePath(bad)).toBe(false);
    }
    expect(parse({ images: [{ path: "products/../../secret.webp" }] }).success).toBe(false);
  });
});

describe("magic bytes", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);
  const ascii = (s: string) => new TextEncoder().encode(s);
  it("recognises jpeg, png, webp", () => {
    expect(detectImageKind(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpeg");
    expect(detectImageKind(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("png");
    const webp = new Uint8Array(16);
    webp.set(ascii("RIFF"), 0);
    webp.set(ascii("WEBP"), 8);
    expect(detectImageKind(webp)).toBe("webp");
    expect(isAcceptedImage(webp, "image/webp")).toBe("webp");
  });
  it("rejects svg, html, exe, gif and mismatched MIME", () => {
    expect(detectImageKind(ascii('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBe(null);
    expect(detectImageKind(ascii("<!doctype html><script>alert(1)</script>"))).toBe(null);
    expect(detectImageKind(bytes(0x4d, 0x5a, 0x90, 0x00))).toBe(null); // MZ = .exe
    expect(detectImageKind(ascii("GIF89a......"))).toBe(null);
    expect(detectImageKind(new Uint8Array())).toBe(null);
    expect(isAcceptedImage(bytes(0xff, 0xd8, 0xff, 0xe0), "image/png")).toBe(null);
  });
});

describe("safe next redirect", () => {
  it.each([
    ["/admin", "/admin"],
    ["/admin/produkt/nowy", "/admin/produkt/nowy"],
    ["/admin/nowe-haslo", "/admin/nowe-haslo"],
    ["/admin/gotowe?id=1", "/admin/gotowe?id=1"],
  ])("allows %s", (input, out) => expect(safeAdminNext(input)).toBe(out));
  it.each([
    "https://evil.com/admin",
    "//evil.com/admin",
    "/\\evil.com",
    "/%2F%2Fevil.com",
    "/administrator",
    "/",
    "/admin/../",
    "javascript:alert(1)",
    "admin",
    "",
    null,
    undefined,
    "/admin\n/x",
  ])("refuses %j", (input) => expect(safeAdminNext(input as string | null)).toBe("/admin"));
});

describe("passwords", () => {
  it("requires 12+ chars and matching repeat", () => {
    expect(newPasswordSchema.safeParse({ password: "short", repeat: "short" }).success).toBe(false);
    expect(newPasswordSchema.safeParse({ password: "czapka-z-pomponem", repeat: "czapka-z-pomponen" }).success).toBe(false);
    expect(newPasswordSchema.safeParse({ password: "czapka-z-pomponem", repeat: "czapka-z-pomponem" }).success).toBe(true);
  });
});

describe("login throttle (best effort)", () => {
  it("blocks after 5 failures per ip+email", () => {
    __resetRateLimits();
    for (let i = 0; i < 5; i++) {
      expect(canTryLogin("1.1.1.1", "mama@example.com")).toBe(true);
      recordFailedLogin("1.1.1.1", "mama@example.com");
    }
    expect(canTryLogin("1.1.1.1", "mama@example.com")).toBe(false);
    expect(canTryLogin("2.2.2.2", "mama@example.com")).toBe(true);
    expect(canTryLogin("1.1.1.1", "mama@example.com", Date.now() + 11 * 60 * 1000)).toBe(true);
  });
});
