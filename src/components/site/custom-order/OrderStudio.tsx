"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { siteConfig } from "@/config/site";
import { Przyklad } from "@/components/ui/Przyklad";
import { YarnBallArt } from "@/components/art/YarnBallArt";
import { SwatchPicker } from "./SwatchPicker";
import {
  buildMailto,
  buildOrderMessage,
  copyText,
  isDraftValid,
  matchSwatchIndex,
  orderTypes,
  type OrderDraft,
  type OrderType,
} from "./message";

type SimilarDetail = { name: string; colour: string | null };

/**
 * Interactive part of "Na zamówienie": yarn swatches, the four steps
 * (passed in from the server component) and the message composer.
 * Nothing is sent from this page: the visitor's own mail app or Instagram does it.
 */
export function OrderStudio({ steps }: { steps: ReactNode }) {
  const swatches = siteConfig.swatches;
  const { email, instagramHandle } = siteConfig.contact;
  const uid = useId();
  const ids = {
    swatchLabel: `${uid}-kolor`,
    typeLegend: `${uid}-typ`,
    size: `${uid}-rozmiar`,
    sizeHint: `${uid}-rozmiar-hint`,
    message: `${uid}-wiadomosc`,
    error: `${uid}-blad`,
    preview: `${uid}-podglad`,
  };

  const [colourIndex, setColourIndex] = useState<number | null>(null);
  const [type, setType] = useState<OrderType | null>(null);
  const [size, setSize] = useState("");
  const [message, setMessage] = useState("");
  const [showError, setShowError] = useState(false);
  const [status, setStatus] = useState("");

  const messageRef = useRef<HTMLTextAreaElement>(null);
  const swatchGroupRef = useRef<HTMLDivElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);

  const colour = colourIndex === null ? null : swatches[colourIndex].name;
  const draft: OrderDraft = { type, colour, size, message };
  const valid = isDraftValid(draft);
  const errorVisible = showError && !valid;
  const composed = buildOrderMessage(draft);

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
      setShowError(false);
      setStatus("Wpisaliśmy nazwę rzeczy do wiadomości. Możesz ją zmienić i dopisać szczegóły.");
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

  /** Returns true when the draft can go; otherwise shows the error and focuses the message field. */
  function guard(): boolean {
    if (valid) return true;
    setShowError(true);
    // Restart the one-time shake (class is removed again on animationend).
    const box = shakeRef.current;
    if (box) {
      box.classList.remove("shake-once");
      void box.offsetWidth;
      box.classList.add("shake-once");
    }
    setStatus("");
    messageRef.current?.focus();
    return false;
  }

  async function copyOnly() {
    if (!guard()) return;
    const ok = await copyText(composed);
    setStatus(
      ok
        ? "Skopiowano wiadomość. Wklej ją, gdy dane kontaktowe będą już na stronie."
        : "Nie udało się skopiować. Zaznacz tekst w podglądzie i skopiuj go ręcznie.",
    );
  }

  async function openInstagram() {
    if (!guard() || !instagramHandle) return;
    const copying = copyText(composed);
    // Open inside the click so the browser does not block the new tab.
    window.open(`https://ig.me/m/${encodeURIComponent(instagramHandle)}`, "_blank", "noopener,noreferrer");
    const ok = await copying;
    setStatus(
      ok
        ? "Skopiowano wiadomość, wklej ją na Instagramie."
        : "Nie udało się skopiować. Zaznacz tekst w podglądzie i skopiuj go ręcznie.",
    );
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!guard()) return;
    if (email) window.location.href = buildMailto(email, draft);
    else void copyOnly();
  }

  function focusSwatches() {
    const group = swatchGroupRef.current;
    const target = group?.querySelector<HTMLButtonElement>('[tabindex="0"]');
    group?.scrollIntoView({ block: "center", behavior: "smooth" });
    target?.focus({ preventScroll: true });
  }

  const describedByMessage = errorVisible ? ids.error : undefined;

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
          Kolory przykład. Prawdziwa paleta to włóczki, które mama ma na półce. <Przyklad />
        </p>
      </div>

      {/* ---------------- steps (server-rendered) */}
      {steps}

      {/* ---------------- composer */}
      <div
        id="napisz-do-mamy"
        className="mt-10 rounded-[3px] border border-kraft-line bg-paper p-5 shadow-warm-sm sm:p-7 md:mt-12 lg:p-8"
      >
        <p className="t-hand">list do mamy</p>
        <h3 className="t-h3 mt-1">Napisz w sprawie zamówienia</h3>
        <p className="mt-2 text-ink-soft">
          Zaznacz, co Cię interesuje, i dopisz kilka słów. Cenę i termin mama ustali z Tobą w odpowiedzi.
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-6">
          <fieldset aria-describedby={describedByMessage}>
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
                <span className="text-ink-soft">do ustalenia z mamą</span>
              )}
              <button
                type="button"
                onClick={focusSwatches}
                className="text-link min-h-12 px-1 font-medium"
              >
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
              onChange={(e) => setSize(e.target.value)}
              aria-describedby={ids.sizeHint}
              autoComplete="off"
              className="mt-2 block min-h-12 w-full rounded-[3px] border-[1.5px] border-ink/55 bg-paper px-3.5 py-2.5 text-base text-ink focus-visible:border-sea-deep"
            />
          </div>

          <div ref={shakeRef} onAnimationEnd={(e) => e.currentTarget.classList.remove("shake-once")}>
            <label htmlFor={ids.message} className="font-semibold text-ink">
              Twoja wiadomość
            </label>
            <textarea
              id={ids.message}
              ref={messageRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              aria-invalid={errorVisible || undefined}
              aria-describedby={describedByMessage}
              placeholder="Np. czapka dla córki na zimę, z dużym pomponem"
              className={`mt-2 block w-full resize-y rounded-[3px] border-[1.5px] bg-paper px-3.5 py-3 text-base text-ink placeholder:text-muted focus-visible:border-sea-deep ${
                errorVisible ? "border-bark" : "border-ink/55"
              }`}
            />
            {errorVisible ? (
              <p id={ids.error} className="mt-2 flex items-start gap-2 font-medium text-bark-deep">
                <ErrorMark />
                Wybierz, co chcesz zamówić, albo napisz kilka słów w wiadomości.
              </p>
            ) : null}
          </div>

          {/* preview */}
          <div>
            <p id={ids.preview} className="font-semibold text-ink">
              Tak będzie wyglądać wiadomość
            </p>
            <div
              aria-labelledby={ids.preview}
              role="group"
              className="mt-2 whitespace-pre-wrap rounded-[3px] border-l-2 border-dashed border-bark bg-paper-deep px-4 py-3.5 text-[0.9375rem] leading-relaxed text-ink [overflow-wrap:anywhere]"
            >
              {composed}
            </div>
          </div>

          {/* actions */}
          <div className="space-y-3">
            {email || instagramHandle ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {email ? (
                  <button type="submit" className="btn btn-primary w-full sm:w-auto">
                    Napisz w sprawie zamówienia
                  </button>
                ) : null}
                {instagramHandle ? (
                  <button
                    type="button"
                    onClick={openInstagram}
                    className={`btn w-full sm:w-auto ${email ? "btn-secondary" : "btn-primary"}`}
                  >
                    Napisz na Instagramie
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                <p className="text-ink-soft">
                  Dane kontaktowe pojawią się wkrótce. <span className="whitespace-nowrap">E-mail:</span>{" "}
                  <span className="t-hand whitespace-nowrap text-[1.125rem]">[adres e-mail]</span>
                </p>
                <button type="submit" className="btn btn-primary w-full sm:w-auto">
                  Skopiuj wiadomość
                </button>
              </>
            )}
            <p role="status" aria-live="polite" className="min-h-[1.5rem] font-medium text-sea-deep">
              {status}
            </p>
            <p className="t-small text-ink-soft">
              Strona niczego nie wysyła ani nie zapisuje. Wiadomość wyślesz ze swojej poczty lub Instagrama.
            </p>
          </div>
        </form>
      </div>
    </div>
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
