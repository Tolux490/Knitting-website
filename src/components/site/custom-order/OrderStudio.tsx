"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { siteConfig } from "@/config/site";
import { Przyklad } from "@/components/ui/Przyklad";
import { YarnBallArt } from "@/components/art/YarnBallArt";
import { sendInquiry } from "@/app/_actions/inquiry";
import { checkInquiry, INQUIRY_LIMITS, INQUIRY_MESSAGES, parseContact, type InquiryFieldErrors } from "@/lib/inquiry/shared";
import { SwatchPicker } from "./SwatchPicker";
import { buildOrderMessage, copyText, matchSwatchIndex, orderTypes, type OrderDraft, type OrderType } from "./message";

type SimilarDetail = { name: string; colour: string | null };

const inputClass =
  "mt-2 block min-h-12 w-full rounded-[3px] border-[1.5px] bg-paper px-3.5 py-2.5 text-base text-ink placeholder:text-muted focus-visible:border-sea-deep";

/**
 * Interactive part of "Na zamówienie": yarn swatches, the four steps
 * (passed in from the server component) and the inquiry form.
 * The form goes to a server action that e-mails mum (see src/app/_actions/inquiry.ts).
 * `canSend` is false until the e-mail settings exist; then the form says so
 * instead of pretending to send.
 */
export function OrderStudio({ steps, canSend }: { steps: ReactNode; canSend: boolean }) {
  const swatches = siteConfig.swatches;
  const { instagramHandle } = siteConfig.contact;
  const uid = useId();
  const ids = {
    swatchLabel: `${uid}-kolor`,
    typeLegend: `${uid}-typ`,
    size: `${uid}-rozmiar`,
    sizeHint: `${uid}-rozmiar-hint`,
    message: `${uid}-wiadomosc`,
    messageError: `${uid}-blad`,
    name: `${uid}-imie`,
    contact: `${uid}-kontakt`,
    contactHint: `${uid}-kontakt-hint`,
    contactError: `${uid}-kontakt-blad`,
    trap: `${uid}-www`,
  };

  const [colourIndex, setColourIndex] = useState<number | null>(null);
  const [type, setType] = useState<OrderType | null>(null);
  const [size, setSize] = useState("");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [trap, setTrap] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<InquiryFieldErrors>({});
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<"email" | "phone" | null>(null);

  const messageRef = useRef<HTMLTextAreaElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const swatchGroupRef = useRef<HTMLDivElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const colour = colourIndex === null ? null : swatches[colourIndex].name;
  const draft: OrderDraft = { type, colour, size, message };
  const liveErrors = checkInquiry({ type, message, contact });
  const errors: InquiryFieldErrors = attempted ? { ...serverErrors, ...liveErrors } : {};
  // A server error for a field disappears as soon as the field is fixed.
  if (attempted && !liveErrors.message) delete errors.message;
  if (attempted && !liveErrors.contact) delete errors.contact;

  // A sold / custom-only tag's "Zamów podobną" fills the form in.
  useEffect(() => {
    function onSimilar(e: Event) {
      const detail = (e as CustomEvent<SimilarDetail>).detail;
      if (!detail || typeof detail.name !== "string") return;
      setMessage(`Chciałabym/Chciałbym coś podobnego do: ${detail.name}`);
      const match = matchSwatchIndex(
        swatches.map((s) => s.name),
        detail.colour,
      );
      if (match !== null) setColourIndex(match);
      setSentTo(null);
      setStatus("Nazwa rzeczy jest już w wiadomości. Możesz ją zmienić i dopisać szczegóły.");
      requestAnimationFrame(() => {
        const el = messageRef.current;
        if (!el) return;
        el.focus({ preventScroll: true });
        el.setSelectionRange(el.value.length, el.value.length);
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      });
    }
    window.addEventListener("order:similar", onSimilar);
    return () => window.removeEventListener("order:similar", onSimilar);
  }, [swatches]);

  useEffect(() => {
    if (sentTo) doneRef.current?.focus();
  }, [sentTo]);

  function shake() {
    // Restart the one-time shake (class is removed again on animationend).
    const box = shakeRef.current;
    if (!box) return;
    box.classList.remove("shake-once");
    void box.offsetWidth;
    box.classList.add("shake-once");
  }

  /** Shows what is missing and moves focus to the first field to fix. */
  function showProblems(found: InquiryFieldErrors) {
    setAttempted(true);
    setStatus("");
    shake();
    if (found.message) messageRef.current?.focus();
    else if (found.contact) contactRef.current?.focus();
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    const found = checkInquiry({ type, message, contact });
    if (Object.keys(found).length > 0) {
      setServerErrors({});
      showProblems(found);
      return;
    }
    if (!canSend) {
      setStatus("Wysyłanie wiadomości jeszcze nie działa w tej wersji strony. Nic nie zostało wysłane.");
      return;
    }
    setSending(true);
    setStatus("Wysyłam…");
    try {
      const result = await sendInquiry({ type, colour, size, message, name, contact, website: trap });
      if (result.ok) {
        setSentTo(parseContact(contact)?.kind ?? "email");
        setStatus("");
        return;
      }
      if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
        setServerErrors(result.fieldErrors);
        showProblems(result.fieldErrors);
      }
      setStatus(result.error);
    } catch {
      setStatus("Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.");
    } finally {
      setSending(false);
    }
  }

  function startOver() {
    setType(null);
    setSize("");
    setMessage("");
    setAttempted(false);
    setServerErrors({});
    setSentTo(null);
    requestAnimationFrame(() => messageRef.current?.focus());
  }

  async function openInstagram() {
    if (!instagramHandle) return;
    if (type === null && message.trim() === "") {
      showProblems({ message: INQUIRY_MESSAGES.message });
      return;
    }
    const copying = copyText(buildOrderMessage(draft));
    // Open inside the click so the browser does not block the new tab.
    window.open(`https://ig.me/m/${encodeURIComponent(instagramHandle)}`, "_blank", "noopener,noreferrer");
    const ok = await copying;
    setStatus(
      ok
        ? "Skopiowano wiadomość, wklej ją na Instagramie."
        : "Nie udało się skopiować. Przepisz wiadomość na Instagramie.",
    );
  }

  function focusSwatches() {
    const group = swatchGroupRef.current;
    const target = group?.querySelector<HTMLButtonElement>('[tabindex="0"]');
    group?.scrollIntoView({ block: "center", behavior: "smooth" });
    target?.focus({ preventScroll: true });
  }

  return (
    <div>
      {/* ---------------- swatches */}
      <div className="mt-8 md:mt-10">
        <h3 id={ids.swatchLabel} className="t-h3">
          Kolor włóczki
        </h3>
        <div className="mt-2">
          <SwatchPicker
            swatches={swatches}
            value={colourIndex}
            onChange={setColourIndex}
            labelledBy={ids.swatchLabel}
            groupRef={swatchGroupRef}
          />
        </div>
        <p className="mt-1 flex min-h-[2rem] items-baseline gap-2">
          {colour ? (
            <>
              <span className="text-ink-soft">Wybrany kolor:</span>
              <span className="t-hand text-[1.375rem] lg:text-[1.5rem]">{colour}</span>
            </>
          ) : (
            <span className="text-ink-soft">Kliknij włóczkę, żeby wybrać kolor.</span>
          )}
        </p>
        <p className="mt-2 max-w-[40rem] text-[0.9375rem] text-ink-soft">
          Kolory przykład. Robię z różnych włóczek, zależnie od tego, co akurat mam, więc napisz, a powiem, jakie kolory mam teraz.{" "}
          <Przyklad />
        </p>
      </div>

      {/* ---------------- steps (server-rendered) */}
      {steps}

      {/* ---------------- inquiry form */}
      <div
        id="napisz-do-mnie"
        className="mt-10 rounded-[3px] border border-kraft-line bg-paper p-5 shadow-warm-sm sm:p-7 md:mt-12 lg:p-8"
      >
        {sentTo ? (
          <div ref={doneRef} tabIndex={-1} role="status" className="py-4 outline-none">
            <p className="t-hand">dziękuję!</p>
            <h3 className="t-h3 mt-1">Wiadomość doszła</h3>
            <p className="mt-3 max-w-[40ch] text-ink-soft">
              {sentTo === "email"
                ? "Odpiszę na Twój e-mail, gdy tylko ją przeczytam."
                : "Odezwę się na podany numer, gdy tylko ją przeczytam."}
            </p>
            <button type="button" onClick={startOver} className="text-link mt-5 min-h-12 px-1 font-medium">
              Napisz kolejną wiadomość
            </button>
          </div>
        ) : (
          <>
            <p className="t-hand">list do mnie</p>
            <h3 className="t-h3 mt-1">Napisz w sprawie zamówienia</h3>
            <p className="mt-2 text-ink-soft">
              Zaznacz, co Cię interesuje, dopisz kilka słów i zostaw e-mail albo telefon. Cenę i termin ustalę z Tobą w
              odpowiedzi.
            </p>

            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-6">
              <fieldset aria-describedby={errors.message ? ids.messageError : undefined}>
                <legend id={ids.typeLegend} className="font-semibold text-ink">
                  Co chcesz zamówić
                </legend>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {orderTypes.map((t) => {
                    const checked = type === t.value;
                    return (
                      <label key={t.value} className="relative cursor-pointer">
                        <input
                          type="radio"
                          name={`${uid}-typ`}
                          value={t.value}
                          checked={checked}
                          onChange={() => setType(t.value)}
                          className="peer sr-only"
                        />
                        <span
                          className={`inline-flex min-h-12 items-center gap-2 rounded-full border-[1.5px] px-5 font-medium transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-sea-deep ${
                            checked
                              ? "border-sea-deep bg-sea-deep text-paper"
                              : "border-ink/70 bg-paper text-ink hover:bg-kraft"
                          }`}
                        >
                          {checked ? <CheckMark /> : null}
                          {t.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <p className="font-semibold text-ink">Kolor</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {colourIndex !== null ? (
                    <span className="inline-flex items-center gap-2">
                      <YarnBallArt color={swatches[colourIndex].hex} size={26} />
                      <span>{colour}</span>
                    </span>
                  ) : (
                    <span className="text-ink-soft">do ustalenia ze mną</span>
                  )}
                  <button type="button" onClick={focusSwatches} className="text-link min-h-12 px-1 font-medium">
                    {colourIndex !== null ? "zmień kolor" : "wybierz kolor"}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor={ids.size} className="font-semibold text-ink">
                  Rozmiar <span className="font-normal text-ink-soft">(nieobowiązkowo)</span>
                </label>
                <p id={ids.sizeHint} className="t-small mt-0.5 text-ink-soft">
                  np. obwód głowy 56 cm
                </p>
                <input
                  id={ids.size}
                  type="text"
                  value={size}
                  maxLength={INQUIRY_LIMITS.size}
                  onChange={(e) => setSize(e.target.value)}
                  aria-describedby={ids.sizeHint}
                  autoComplete="off"
                  className={`${inputClass} border-ink/55`}
                />
              </div>

              <div ref={shakeRef} onAnimationEnd={(e) => e.currentTarget.classList.remove("shake-once")} className="space-y-6">
                <div>
                  <label htmlFor={ids.message} className="font-semibold text-ink">
                    Twoja wiadomość
                  </label>
                  <textarea
                    id={ids.message}
                    ref={messageRef}
                    value={message}
                    maxLength={INQUIRY_LIMITS.message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={4}
                    aria-invalid={errors.message ? true : undefined}
                    aria-describedby={errors.message ? ids.messageError : undefined}
                    placeholder="Np. czapka dla córki na zimę, z szerokim wywinięciem"
                    className={`${inputClass} resize-y py-3 ${errors.message ? "border-bark" : "border-ink/55"}`}
                  />
                  {errors.message ? <FieldError id={ids.messageError}>{errors.message}</FieldError> : null}
                </div>

                <div>
                  <label htmlFor={ids.contact} className="font-semibold text-ink">
                    E-mail lub telefon
                  </label>
                  <p id={ids.contactHint} className="t-small mt-0.5 text-ink-soft">
                    Tu odpiszę. Na przykład ania@poczta.pl albo 600 100 200.
                  </p>
                  <input
                    id={ids.contact}
                    ref={contactRef}
                    type="text"
                    inputMode="email"
                    value={contact}
                    maxLength={INQUIRY_LIMITS.contact}
                    onChange={(e) => setContact(e.target.value)}
                    autoComplete="email"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-invalid={errors.contact ? true : undefined}
                    aria-describedby={`${ids.contactHint}${errors.contact ? ` ${ids.contactError}` : ""}`}
                    className={`${inputClass} ${errors.contact ? "border-bark" : "border-ink/55"}`}
                  />
                  {errors.contact ? <FieldError id={ids.contactError}>{errors.contact}</FieldError> : null}
                </div>
              </div>

              <div>
                <label htmlFor={ids.name} className="font-semibold text-ink">
                  Imię <span className="font-normal text-ink-soft">(nieobowiązkowo)</span>
                </label>
                <input
                  id={ids.name}
                  type="text"
                  value={name}
                  maxLength={INQUIRY_LIMITS.name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="given-name"
                  className={`${inputClass} border-ink/55`}
                />
              </div>

              {/* Honeypot: off-screen and skipped by keyboard and screen readers. People never see it. */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label htmlFor={ids.trap}>Strona internetowa</label>
                <input
                  id={ids.trap}
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={trap}
                  onChange={(e) => setTrap(e.target.value)}
                />
              </div>

              {/* actions */}
              <div className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <button type="submit" disabled={sending} aria-disabled={sending} className="btn btn-primary w-full sm:w-auto">
                    {sending ? "Wysyłam…" : "Wyślij wiadomość"}
                  </button>
                  {instagramHandle ? (
                    <button type="button" onClick={openInstagram} className="btn btn-secondary w-full sm:w-auto">
                      Napisz na Instagramie
                    </button>
                  ) : null}
                </div>
                <p role="status" aria-live="polite" className="min-h-[1.5rem] font-medium text-sea-deep">
                  {status}
                </p>
                <p className="t-small text-ink-soft">
                  Wiadomość trafi prosto do mnie. Twój e-mail lub telefon wykorzystam tylko po to, żeby odpisać.{" "}
                  <a href="/polityka-prywatnosci#wiadomosci" className="text-link">
                    Polityka prywatności
                  </a>
                  .
                </p>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-2 flex items-start gap-2 font-medium text-bark-deep">
      <ErrorMark />
      {children}
    </p>
  );
}

function CheckMark() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path
        d="M2.8 8.6c1.3 1.1 2.4 2.3 3.4 3.7 1.9-3.4 4.2-6.3 7-8.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ErrorMark() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className="mt-0.5 shrink-0">
      <path
        d="M10.2 2.4c4.3.1 7.5 3.5 7.4 7.8-.1 4.2-3.5 7.4-7.7 7.3C5.7 17.4 2.4 14 2.5 9.8 2.6 5.6 6 2.3 10.2 2.4z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M10 6v5.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="10" cy="14" r="1.1" fill="currentColor" />
    </svg>
  );
}
