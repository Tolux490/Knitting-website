/**
 * A yarn ball drawn in code. Used for colour swatches and (large) for the
 * footer ball where the page thread ends. TEMPORARY until sister's
 * public/assets/sister/icons/yarn.svg / her footer ball drawing exists.
 */
export function YarnBallArt({
  color = "var(--sea)",
  size = 56,
  className = "",
  strand = "rgb(33 49 58 / 0.35)",
  outline = "var(--ink)",
}: {
  color?: string;
  size?: number;
  className?: string;
  strand?: string;
  outline?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <path
        d="M32.4 59.2c-15.2.4-27.4-11.6-27.6-26.7C4.6 17.3 16.8 5 31.9 4.8c15.2-.2 27.4 11.9 27.4 27.1 0 15-12 26.9-26.9 27.3z"
        fill={color}
        stroke={outline}
        strokeWidth="1.4"
      />
      <g fill="none" stroke={strand} strokeWidth="1.5" strokeLinecap="round">
        <path d="M11.2 19.6c11.3 1.4 24.5 11.4 29.9 36.4" />
        <path d="M17.6 10.6c11.1 4.3 22 16.8 26.4 42.1" />
        <path d="M6.6 36.4c10.4-1.4 22.7 4.6 27.4 21.8" />
        <path d="M54.6 17.8c-11.2 4-21.4 13.8-25.6 37.8" />
        <path d="M58.3 30.1c-8.6 3.5-15 10.6-18.2 25.7" />
      </g>
    </svg>
  );
}
