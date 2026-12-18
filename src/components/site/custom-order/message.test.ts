import { describe, expect, it } from "vitest";
import { buildMailto, buildOrderMessage, buildOrderSubject, isDraftValid, matchSwatchIndex } from "./message";

const names = ["morski", "głęboki morski", "len", "butelkowa zieleń"];

describe("custom order message", () => {
  it("needs a type or a message", () => {
    expect(isDraftValid({ type: null, colour: "morski", size: "56", message: "  " })).toBe(false);
    expect(isDraftValid({ type: "szalik", colour: null, size: "", message: "" })).toBe(true);
    expect(isDraftValid({ type: null, colour: null, size: "", message: "Hej" })).toBe(true);
  });

  it("composes plain Polish text", () => {
    const text = buildOrderMessage({ type: "czapka", colour: "len", size: "obwód głowy 56 cm.", message: "Na zimę" });
    expect(text).toBe("Dzień dobry!\n\nChcę zamówić: czapkę.\nKolor: len.\nRozmiar: obwód głowy 56 cm.\n\nNa zimę\n\nPozdrawiam");
    expect(buildOrderMessage({ type: null, colour: null, size: "", message: "x" })).toContain("Kolor: do ustalenia.");
  });

  it("builds an encoded mailto with CRLF breaks", () => {
    const url = buildMailto("mama@example.com", { type: "komplet", colour: "morski", size: "", message: "a&b?" });
    expect(url.startsWith("mailto:mama@example.com?subject=")).toBe(true);
    expect(url).toContain(encodeURIComponent("Zamówienie: komplet, kolor morski"));
    expect(url).toContain("%0D%0A");
    expect(url).toContain(encodeURIComponent("a&b?"));
    expect(buildOrderSubject({ type: null, colour: null, size: "", message: "x" })).toBe("Rzecz na zamówienie");
  });

  it("matches a product colour to a swatch", () => {
    expect(matchSwatchIndex(names, "Morski")).toBe(0);
    expect(matchSwatchIndex(names, "głęboki morski z ecru")).toBe(1);
    expect(matchSwatchIndex(names, "czapka, butelkowa zieleń")).toBe(3);
    expect(matchSwatchIndex(names, "fiolet")).toBeNull();
    expect(matchSwatchIndex(names, null)).toBeNull();
  });
});
