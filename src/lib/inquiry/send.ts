import "server-only";

/**
 * Sends a custom-order inquiry to mum's mailbox through Resend (resend.com).
 *
 * Server-only. All three values are SERVER environment variables (no
 * NEXT_PUBLIC_ prefix), so neither the key nor mum's address ever reaches the
 * browser:
 *   RESEND_API_KEY       Resend → API Keys (permission: "Sending access" only)
 *   INQUIRY_TO_EMAIL     where inquiries arrive (mum's e-mail)
 *   INQUIRY_FROM_EMAIL   sender on a domain verified in Resend, e.g.
 *                        "Strona <zamowienia@twoja-domena.pl>"
 */
type InquiryEnv = { apiKey: string; to: string; from: string };

function inquiryEnv(): InquiryEnv | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = process.env.INQUIRY_TO_EMAIL?.trim();
  const from = process.env.INQUIRY_FROM_EMAIL?.trim();
  if (!apiKey || !to || !from) return null;
  return { apiKey, to, from };
}

export function isInquiryConfigured(): boolean {
  return inquiryEnv() !== null;
}

export type SendResult = { ok: true } | { ok: false; reason: "not-configured" | "failed" };

export async function sendInquiryEmail(mail: {
  subject: string;
  text: string;
  replyTo: string | null;
}): Promise<SendResult> {
  const env = inquiryEnv();
  if (!env) return { ok: false, reason: "not-configured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.from,
        to: [env.to],
        subject: mail.subject,
        text: mail.text,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) {
      // Status only: the response body could echo the visitor's data into logs.
      console.error("[inquiry] Resend refused the e-mail, status", res.status);
      return { ok: false, reason: "failed" };
    }
    return { ok: true };
  } catch (e) {
    console.error("[inquiry] sending failed:", e instanceof Error ? e.name : "unknown error");
    return { ok: false, reason: "failed" };
  }
}
