"use client";

import { useId, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

export type FaqItem = { q: string; a: ReactNode };

/**
 * Accordion: each question is a real <button> (Enter/Space for free) with
 * aria-expanded/aria-controls; answers are labelled regions. Closed by
 * default, several may be open. Height animates smoothly; reduced motion
 * makes it instant. Closed answers are inert, so nothing hidden is focusable.
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const reduce = useReducedMotion();
  const base = useId();

  function toggle(i: number) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <div>
      <HandRule />
      {items.map((item, i) => {
        const isOpen = open.has(i);
        const btnId = `${base}-q${i}`;
        const panelId = `${base}-a${i}`;
        return (
          <div key={item.q}>
            <h3>
              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(i)}
                className="group flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left text-[1.0625rem] font-semibold text-ink lg:text-[1.125rem]"
              >
                <span className="transition-colors duration-150 group-hover:text-sea-deep">{item.q}</span>
                <PlusMinus open={isOpen} instant={!!reduce} />
              </button>
            </h3>
            <motion.div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              inert={!isOpen}
              initial={false}
              animate={isOpen ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : {
                      height: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
                      opacity: { duration: isOpen ? 0.28 : 0.16, delay: isOpen ? 0.06 : 0 },
                    }
              }
              className="overflow-hidden"
            >
              <div className="max-w-[60ch] pb-6 text-ink-soft">{item.a}</div>
            </motion.div>
            <HandRule variant={i % 3} />
          </div>
        );
      })}
    </div>
  );
}

/** Plus that morphs into a minus: the vertical stroke turns flat and fades. */
function PlusMinus({ open, instant }: { open: boolean; instant: boolean }) {
  const t = instant ? { duration: 0 } : { type: "spring" as const, stiffness: 320, damping: 24 };
  return (
    <span
      aria-hidden="true"
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-[1.5px] border-ink/25 text-sea-deep transition-colors duration-150 group-hover:border-sea-deep"
    >
      <svg viewBox="0 0 20 20" width="18" height="18">
        <motion.path
          d="M3.6 10.2c4.3-.3 8.6-.3 12.8 0"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
          initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={t}
          style={{ originX: "50%", originY: "50%" }}
        />
        <motion.path
          d="M10.1 3.6c-.3 4.3-.2 8.6.1 12.8"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
          initial={false}
          animate={{ rotate: open ? 90 : 0, scaleY: open ? 0.2 : 1, opacity: open ? 0 : 1 }}
          transition={t}
          style={{ originX: "50%", originY: "50%" }}
        />
      </svg>
    </span>
  );
}

/** Slightly uneven hairline, like a line drawn with a ruler that slipped. */
function HandRule({ variant = 0 }: { variant?: number }) {
  const d = [
    "M0 2.2C120 1.4 260 2.9 400 2 540 1.2 700 2.8 800 1.9",
    "M0 1.8C150 2.8 300 1.2 450 2.3 580 3 700 1.5 800 2.2",
    "M0 2.4C100 1.6 230 2.6 380 1.7 520 1 660 2.7 800 2",
  ][variant % 3];
  return (
    <svg viewBox="0 0 800 4" preserveAspectRatio="none" aria-hidden="true" className="block h-1 w-full">
      <path d={d} fill="none" stroke="var(--ink)" strokeOpacity="0.22" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
