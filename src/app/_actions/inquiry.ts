"use server";

import { headers } from "next/headers";
import { hit } from "@/lib/admin/rate-limit";
import {
  checkInquiry,
  inquiryBody,
  inquirySchema,
  inquirySubject,
  parseContact,
  type InquiryFieldErrors,
} from "@/lib/inquiry/shared";
import { sendInquiryEmail } from "@/lib/inquiry/send";

export type InquiryResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: InquiryFieldErrors };

const FAILED = "Nie udało się wysłać. Spróbuj za chwilę jeszcze raz.";
const TOO_MANY = "Wysłano już kilka wiadomości. Spróbuj ponownie za kilka minut.";
const NOT_CONNECTED = "Wysyłanie wiadomości nie jest jeszcze włączone.";

async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || h.get("x-real-ip") || "unknown").slice(0, 64);
}

/**
 * Custom-order form → e-mail to mum. Everything is checked again here:
 * the browser's checks are only for convenience.
 */
export async function sendInquiry(input: unknown): Promise<InquiryResult> {
  const parsed = inquirySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: FAILED };
  const d = parsed.data;

  // Honeypot filled in: a bot. Answer like a success, send nothing.
  if (d.website && d.website.trim() !== "") return { ok: true };

  const fieldErrors = checkInquiry(d);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Popraw zaznaczone pola.", fieldErrors };
  }
  const contact = parseContact(d.contact);
  if (!contact) return { ok: false, error: FAILED };

  // Best-effort throttle (in memory, per server instance): 5 per IP and 60 in total per 10 minutes.
  const ip = await clientIp();
  if (!hit(`inquiry-ip:${ip}`, 5) || !hit("inquiry-all", 60)) return { ok: false, error: TOO_MANY };

  const sent = await sendInquiryEmail({
    subject: inquirySubject(d.type, d.colour),
    text: inquiryBody({ ...d, contact }),
    replyTo: contact.kind === "email" ? contact.value : null,
  });
  if (!sent.ok) return { ok: false, error: sent.reason === "not-configured" ? NOT_CONNECTED : FAILED };
  return { ok: true };
}
