import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250)}` }),
}));

import { checkInquiry, cleanText, inquiryBody, inquirySchema, inquirySubject, parseContact } from "./shared";
import { sendInquiry } from "@/app/_actions/inquiry";

const base = {
  type: "czapka" as const,
  colour: "morski",
  size: "56 cm",
  message: "Na zimę, z wywinięciem",
  name: "Ania",
  contact: "ania@example.com",
  website: "",
};

describe("contact field", () => {
  it("accepts an e-mail or a phone number", () => {
    expect(parseContact(" Ania@Example.com ")).toEqual({ kind: "email", value: "ania@example.com" });
    expect(parseContact("600 100 200")).toEqual({ kind: "phone", value: "600100200" });
    expect(parseContact("+48 600-100-200")).toEqual({ kind: "phone", value: "+48600100200" });
  });

  it("rejects anything else", () => {
    for (const bad of ["", "ania@", "12345", "zadzwoń 600100200", "a@b", "600100200<script>", "1".repeat(20)]) {
      expect(parseContact(bad)).toBeNull();
    }
  });
});

describe("validation", () => {
  it("needs a type or a message, and a contact", () => {
    expect(checkInquiry({ type: null, message: " ", contact: "" })).toEqual({
      message: expect.any(String),
      contact: expect.any(String),
    });
    expect(checkInquiry({ type: "szalik", message: "", contact: "600100200" })).toEqual({});
  });

  it("strips control characters and keeps line breaks", () => {
    expect(cleanText("a\r\nb\u0000c\u202Ed", 100)).toBe("a\nbcd");
    expect(cleanText("x".repeat(50), 10)).toHaveLength(10);
  });

  it("refuses unknown colours, unknown types and extra fields", () => {
    expect(inquirySchema.safeParse({ ...base, colour: "fiolet" }).success).toBe(false);
    expect(inquirySchema.safeParse({ ...base, type: "sweter" }).success).toBe(false);
    expect(inquirySchema.safeParse({ ...base, admin: true }).success).toBe(false);
    expect(inquirySchema.safeParse(base).success).toBe(true);
  });

  it("keeps single-line fields on one line", () => {
    const d = inquirySchema.parse({ ...base, name: "Ania\nBcc: x@y.pl", size: "56\r\ncm" });
    expect(d.name).toBe("Ania Bcc: x@y.pl");
    expect(d.size).toBe("56 cm");
  });

  it("builds the subject only from fixed values", () => {
    expect(inquirySubject("komplet", "len")).toBe("Zapytanie ze strony: komplet, kolor len");
    expect(inquirySubject(null, null)).toBe("Zapytanie ze strony: rzecz na zamówienie");
  });

  it("writes a plain-text body", () => {
    const body = inquiryBody({ ...base, contact: { kind: "phone", value: "600100200" } });
    expect(body).toContain("Telefon: 600100200");
    expect(body).toContain("Kolor: morski");
    expect(body).toContain("Na zimę, z wywinięciem");
  });
});

describe("sendInquiry action", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("INQUIRY_TO_EMAIL", "mama@example.com");
    vi.stubEnv("INQUIRY_FROM_EMAIL", "Strona <zamowienia@example.com>");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("sends one plain-text e-mail with reply-to set to the visitor", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    await expect(sendInquiry(base)).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer re_test");
    const payload = JSON.parse(init.body);
    expect(payload.to).toEqual(["mama@example.com"]);
    expect(payload.reply_to).toBe("ania@example.com");
    expect(payload.subject).toBe("Zapytanie ze strony: czapka, kolor morski");
    expect(payload.html).toBeUndefined();
    expect(payload.text).toContain("E-mail: ania@example.com");
  });

  it("sends no reply-to for a phone number", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    await sendInquiry({ ...base, contact: "600 100 200" });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).reply_to).toBeUndefined();
  });

  it("returns field errors and sends nothing when the form is incomplete", async () => {
    const r = await sendInquiry({ ...base, type: null, message: "", contact: "nie" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.fieldErrors ?? {}).sort()).toEqual(["contact", "message"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("quietly drops honeypot submissions", async () => {
    await expect(sendInquiry({ ...base, website: "http://spam" })).resolves.toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects malformed input", async () => {
    for (const bad of [null, "x", { ...base, message: 5 }, { ...base, message: "x".repeat(5000) }]) {
      const r = await sendInquiry(bad);
      expect(r.ok).toBe(false);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says when sending is not set up, and when the provider fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const off = await sendInquiry(base);
    expect(off).toMatchObject({ ok: false, error: expect.stringContaining("nie jest jeszcze") });
    vi.stubEnv("RESEND_API_KEY", "re_test");
    fetchMock.mockResolvedValue(new Response("nope", { status: 500 }));
    expect((await sendInquiry(base)).ok).toBe(false);
    fetchMock.mockRejectedValue(new Error("offline"));
    expect((await sendInquiry(base)).ok).toBe(false);
  });
});
