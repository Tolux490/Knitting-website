import { useId } from "react";

/**
 * A static running-stitch line (the kind you sew by hand: thread over, under,
 * over). Drawn as a repeating SVG pattern of three slightly different stitches,
 * so it never stretches and never looks like a CSS dashed border.
 * Used under the header, in the footer and as the base art of StitchDivider.
 */
export const STITCH_TILE = 54; // three stitches of 18px
export const STITCH_STEP = 18;

const toneStroke = {
  sea: "var(--sea)",
  bark: "var(--bark)",
  line: "var(--kraft-line)",
} as const;

export type StitchTone = keyof typeof toneStroke;

export function RunningStitch({
  tone = "bark",
  className = "",
  opacity = 1,
  strokeWidth = 1.6,
}: {
  tone?: StitchTone;
  className?: string;
  opacity?: number;
  strokeWidth?: number;
}) {
  const id = `stitch-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const stroke = toneStroke[tone];
  return (
    <svg aria-hidden="true" focusable="false" className={`block h-2 w-full ${className}`} style={{ opacity }}>
      <defs>
        <pattern id={id} width={STITCH_TILE} height="8" patternUnits="userSpaceOnUse">
          <g fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round">
            {/* each stitch is ~11px of thread then ~7px of gap; tiny tilt + bow so it reads hand-sewn */}
            <path d="M2.2 4.7c3.4-.9 6.9-1.1 10.6-.4" />
            <path d="M20.4 4.1c3.6-.5 7.1-.3 10.4.5" />
            <path d="M38.6 4.6c3.2-1 6.8-1 10.9-.1" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="8" fill={`url(#${id})`} />
    </svg>
  );
}
