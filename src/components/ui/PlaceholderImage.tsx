import Image from "next/image";
import type { CSSProperties } from "react";

/**
 * Photo slot with a fixed aspect ratio. If `src` is null (file not dropped in
 * yet), renders an intentional placeholder in the exact final size: paper or
 * light-blue panel, hand-drawn dashed border, small Polish label with the
 * F-number from the blueprint shot list.
 *
 * F1 hero hands · F2 mum at table · F3 product photos · F4 yarn colours
 * F5 yarn close-up/label · F6 parcel · F7 set photo · F8 hero video (later)
 */
export type PlaceholderImageProps = {
  src: string | null;
  alt: string;
  /** e.g. "4 / 5", "1 / 1", "3 / 2" */
  ratio: string;
  /** Shot-list number, e.g. "F1" */
  shot?: string;
  /** Polish placeholder description, e.g. "ręce mamy przy drutach" */
  label: string;
  tone?: "paper" | "mist" | "kraft";
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  style?: CSSProperties;
};

const toneClass = {
  paper: "bg-paper-deep",
  mist: "bg-mist",
  kraft: "bg-kraft",
} as const;

export function PlaceholderImage({
  src,
  alt,
  ratio,
  shot,
  label,
  tone = "mist",
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority = false,
  className = "",
  imgClassName = "",
  style,
}: PlaceholderImageProps) {
  if (src) {
    return (
      <div className={`relative overflow-hidden ${className}`} style={{ aspectRatio: ratio, ...style }}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className={`object-cover ${imgClassName}`}
        />
      </div>
    );
  }
  return (
    <div
      className={`relative overflow-hidden ${toneClass[tone]} ${className}`}
      style={{ aspectRatio: ratio, ...style }}
      role="img"
      aria-label={`Miejsce na zdjęcie: ${label}`}
    >
      <DashedFrame />
      <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
        <p className="t-hand max-w-[22ch] text-[1.0625rem] leading-snug lg:text-[1.1875rem]">
          {shot ? <span className="mr-1 font-bold">{shot}</span> : null}
          miejsce na zdjęcie: {label}
        </p>
      </div>
    </div>
  );
}

/** Slightly irregular dashed border drawn in SVG (reads as hand-drawn, not CSS dashed). */
export function DashedFrame({ inset = 8, color = "var(--bark)" }: { inset?: number; color?: string }) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{ inset }}
      width={`calc(100% - ${inset * 2}px)`}
      height={`calc(100% - ${inset * 2}px)`}
      preserveAspectRatio="none"
      viewBox="0 0 100 100"
    >
      <path
        d="M0.6 0.9 C 30 0.2, 70 1.4, 99.3 0.5 C 99.8 30, 99.1 70, 99.5 99.3 C 70 99.9, 30 98.9, 0.4 99.5 C 0.9 70, 0.1 30, 0.6 0.9 Z"
        fill="none"
        stroke={color}
        strokeWidth="1.4"
        strokeDasharray="7 5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        opacity="0.75"
      />
    </svg>
  );
}
