"use client";

import { useRef, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { YarnBallArt } from "@/components/art/YarnBallArt";

type SwatchItem = { name: string; hex: string };

/**
 * Yarn-ball colour picker. ARIA radio group with roving tabindex:
 * arrows move and select, Home/End jump. Selecting squashes the ball,
 * rolls it with a spring and draws a hand-made ring around it.
 */
export function SwatchPicker({
  swatches,
  value,
  onChange,
  labelledBy,
  groupRef,
}: {
  swatches: readonly SwatchItem[];
  value: number | null;
  onChange: (index: number) => void;
  labelledBy: string;
  groupRef?: React.Ref<HTMLDivElement>;
}) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();

  function select(i: number) {
    onChange(i);
    const el = buttons.current[i];
    el?.focus();
    el?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const last = swatches.length - 1;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = i === last ? 0 : i + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = i === 0 ? last : i - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    if (next !== null) {
      e.preventDefault();
      select(next);
    }
  }

  const tabbable = value ?? 0;

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="-mx-[var(--gutter)] flex gap-1 overflow-x-auto overscroll-x-contain px-[var(--gutter)] pt-2 pb-3 [scrollbar-width:thin] md:mx-0 md:flex-wrap md:gap-x-1.5 md:gap-y-2 md:overflow-visible md:px-0"
    >
      {swatches.map((s, i) => {
        const selected = value === i;
        return (
          <button
            key={s.name}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={i === tabbable ? 0 : -1}
            onClick={() => select(i)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className="group flex w-[4.75rem] lg:w-[5rem] shrink-0 flex-col items-center gap-1.5 rounded-[3px] px-1 pt-1.5 pb-1 text-center"
          >
            <span className="relative grid h-14 w-14 place-items-center">
              <motion.span
                className="block"
                initial={false}
                animate={
                  selected
                    ? { scaleX: [1, 1.16, 0.94, 1.02, 1], scaleY: [1, 0.84, 1.07, 0.99, 1] }
                    : { scaleX: 1, scaleY: 1 }
                }
                whileHover={reduce ? undefined : { y: -2 }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : {
                        scaleX: { duration: 0.55, ease: "easeOut" },
                        scaleY: { duration: 0.55, ease: "easeOut" },
                        y: { type: "spring", stiffness: 400, damping: 20 },
                      }
                }
                style={{ originY: 1 }}
              >
                {/* the roll turns around the ball's centre, so it stays inside the ring */}
                <motion.span
                  className="block"
                  initial={false}
                  animate={{ rotate: selected ? -18 : 0 }}
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 11 }}
                >
                  <YarnBallArt color={s.hex} size={44} />
                </motion.span>
              </motion.span>
              {selected ? <HandRing instant={!!reduce} /> : null}
            </span>
            <span
              className={`text-[0.875rem] leading-tight ${
                selected ? "font-semibold text-ink" : "text-ink-soft group-hover:text-ink"
              }`}
            >
              {s.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Wobbly pen circle that overshoots its start, drawn once on select. */
function HandRing({ instant }: { instant: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <motion.path
        d="M35.5 4.6c14.4 1.4 24.6 13.6 23.7 28.3-.9 15-13.6 26.2-28.6 25.4C15.7 57.5 4.5 45.2 5.2 30.4 5.9 16.1 17.5 5 31.4 4.9c5.5 0 10.4 1.6 14.1 4.4"
        fill="none"
        stroke="var(--sea-deep)"
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={{ pathLength: instant ? 1 : 0, opacity: instant ? 1 : 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={instant ? { duration: 0 } : { duration: 0.45, ease: [0.65, 0, 0.35, 1], delay: 0.08 }}
      />
    </svg>
  );
}
