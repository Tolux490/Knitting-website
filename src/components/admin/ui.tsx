import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Admin building blocks: same paper world as the public site, but bigger and
 * simpler (text ≥ 18px, buttons ≥ 56px). Pure presentational, usable from
 * server and client components.
 */

export const inputClass =
  "block w-full min-h-[56px] rounded-[3px] border-[1.5px] border-ink-soft bg-paper px-4 py-3 text-[1.1875rem] leading-snug text-ink " +
  "placeholder:text-ink-soft/60 transition-colors duration-150 focus:border-sea-deep focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea-deep " +
  "aria-[invalid=true]:border-2 aria-[invalid=true]:border-bark-deep";

export const bigButton = "btn min-h-[56px]! px-6! text-[1.125rem]!";

export function AdminHeading({ kicker, children, id }: { kicker?: string; children: ReactNode; id?: string }) {
  return (
    <div className="mb-6">
      {kicker ? <p className="t-hand mb-1">{kicker}</p> : null}
      <h1 id={id} className="font-serif text-[2rem] leading-tight font-semibold sm:text-[2.375rem]">
        {children}
      </h1>
    </div>
  );
}

export function KraftCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[4px] border border-kraft-line bg-kraft p-5 shadow-warm-sm sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

/** Plain-Polish error next to a field. Marked with "!" and a word, not by colour alone. */
export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-2 flex items-start gap-2 text-[1.125rem] leading-snug font-semibold text-bark-deep">
      <span
        aria-hidden="true"
        className="mt-[1px] inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-bark-deep text-[0.9375rem] font-bold text-paper"
      >
        !
      </span>
      <span>
        <span className="sr-only">Błąd: </span>
        {children}
      </span>
    </p>
  );
}

/** Calm message box for whole-form errors / notices. */
export function Notice({
  tone = "info",
  children,
  id,
  role,
}: {
  tone?: "info" | "error" | "ok";
  children: ReactNode;
  id?: string;
  role?: "alert" | "status";
}) {
  const toneClass =
    tone === "error"
      ? "border-bark-deep/60 bg-paper-deep text-bark-deep"
      : tone === "ok"
        ? "border-sea-deep/40 bg-mist text-ink"
        : "border-kraft-line bg-paper-deep text-ink";
  return (
    <div id={id} role={role} className={`flex items-start gap-3 rounded-[4px] border-[1.5px] p-4 text-[1.125rem] leading-snug ${toneClass}`}>
      {tone === "error" ? (
        <span
          aria-hidden="true"
          className="mt-[1px] inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-bark-deep text-[0.9375rem] font-bold text-paper"
        >
          !
        </span>
      ) : null}
      <div className={tone === "error" ? "font-semibold" : ""}>{children}</div>
    </div>
  );
}

/** Quiet loading state while the session is checked (paper silhouettes). */
export function AdminLoading({ label = "Chwileczkę…" }: { label?: string }) {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <p className="t-hand">{label}</p>
      <div className="h-24 rounded-[4px] bg-kraft/70" />
      <div className="h-24 rounded-[4px] bg-kraft/50" />
    </div>
  );
}

/** Small dashed placeholder thumb when a product has no photo yet. */
export function ThumbPlaceholder({ className = "" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center bg-kraft-deep ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-1 h-[calc(100%-8px)] w-[calc(100%-8px)]">
        <path
          d="M1 1.5 C 30 0.6, 70 2, 99 1 C 99.6 30, 98.8 70, 99.2 99 C 70 99.8, 30 98.6, 0.8 99.3 C 1.3 70, 0.4 30, 1 1.5 Z"
          fill="none"
          stroke="var(--bark)"
          strokeWidth="1.3"
          strokeDasharray="6 5"
          vectorEffect="non-scaling-stroke"
          opacity="0.7"
        />
      </svg>
      <span className="t-hand relative text-[0.9375rem]!">bez zdjęcia</span>
    </div>
  );
}

export function BackLink() {
  return (
    <Link href="/admin" className="text-link mb-4 inline-flex min-h-[48px] items-center gap-2 text-[1.125rem] font-semibold">
      <span aria-hidden="true">←</span> Wróć do listy
    </Link>
  );
}
