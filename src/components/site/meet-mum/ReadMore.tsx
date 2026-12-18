"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * Mobile-only "Czytaj dalej". Below md the rest of the story is hidden until
 * the toggle is pressed; from md up everything shows and the toggle is gone.
 */
export function ReadMore({ intro, rest, badge }: { intro: string; rest: string; badge?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const restId = useId();
  return (
    <>
      <p>
        {intro}{" "}
        <span id={restId} className={open ? undefined : "max-md:hidden"}>
          {rest}
        </span>
        {badge ? <> {badge}</> : null}
      </p>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={restId}
        onClick={() => setOpen((o) => !o)}
        className="text-link mt-1 inline-flex min-h-12 items-center text-base font-semibold md:hidden"
      >
        {open ? "Zwiń" : "Czytaj dalej"}
      </button>
    </>
  );
}
