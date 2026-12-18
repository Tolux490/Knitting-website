import { DashedFrame } from "./PlaceholderImage";

/**
 * Placeholder for a drawing the sister will make (logo, mum at the table,
 * thank-you card...). Looks intentional in screenshots: dashed hand-drawn
 * frame on paper, handwritten label "rysunek siostry: …".
 * If `src` exists, renders her drawing instead.
 */
export function SisterAssetPlaceholder({
  src,
  label,
  alt,
  width,
  height,
  round = false,
  className = "",
}: {
  src?: string | null;
  label: string;
  alt?: string;
  width: number;
  height: number;
  round?: boolean;
  className?: string;
}) {
  if (src) {
    // Sister art is static SVG/PNG from /public: plain <img> keeps SVG crisp.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt ?? ""} width={width} height={height} className={className} />;
  }
  return (
    <div
      className={`relative flex items-center justify-center text-center ${className}`}
      style={{ width: "100%", maxWidth: width, aspectRatio: `${width} / ${height}` }}
      role={alt ? "img" : undefined}
      aria-label={alt ? `Miejsce na rysunek siostry: ${label}` : undefined}
      aria-hidden={alt ? undefined : true}
    >
      {round ? (
        <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path
            d="M50 3.5 C 76 2.8, 97 22, 96.4 50.5 C 95.8 77, 75 97.2, 49 96.5 C 23 95.9, 3.1 76, 3.8 49 C 4.4 23, 24.5 4.1, 50 3.5 Z"
            fill="none"
            stroke="var(--bark)"
            strokeWidth="1.4"
            strokeDasharray="5 4"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ) : (
        <DashedFrame inset={0} />
      )}
      <span className="t-hand relative px-3 text-[0.95rem] leading-tight">rysunek siostry: {label}</span>
    </div>
  );
}
