"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Success drawing: a loose yarn circle draws itself, then a hand-drawn tick
 * inside it. Reduced motion: shown finished, no movement.
 */
export function DoneCheck({ size = 150 }: { size?: number }) {
  const reduce = useReducedMotion();
  const draw = (delay: number, duration: number) =>
    reduce
      ? { initial: false as const, animate: { pathLength: 1, opacity: 1 } }
      : {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: {
            pathLength: { delay, duration, ease: [0.65, 0, 0.35, 1] as const },
            opacity: { delay, duration: 0.01 },
          },
        };

  return (
    <svg viewBox="0 0 160 160" width={size} height={size} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* yarn circle: slightly irregular, overlapping start/end like a wound strand */}
      <motion.path
        d="M84 14c33 1.5 60 28 60.5 63 .6 37-28.6 67.5-65.5 67.8C42 145 15.6 116 15.2 80.4 14.8 45 41.3 15.5 76.8 13.9c14-.6 27.6 3 38.7 10.6"
        stroke="var(--sea)"
        strokeWidth="4"
        {...draw(0, 1.1)}
      />
      <motion.path
        d="M30 52c9-17 27-29 48-30.6M134 104c-6 15-19 28-36 33.5"
        stroke="var(--sea-deep)"
        strokeWidth="1.8"
        strokeOpacity="0.55"
        {...draw(0.7, 0.6)}
      />
      {/* tick */}
      <motion.path
        d="M50 82.5c6.5 5.2 12.6 11.4 18.4 19.2 1.5 2 2.8 2.1 4.1.1C83.5 84 96.2 68.4 112.6 55.2"
        stroke="var(--ink)"
        strokeWidth="6"
        {...draw(1.05, 0.55)}
      />
    </svg>
  );
}
