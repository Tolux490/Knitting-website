import { SisterIcon } from "@/components/art/SisterIcon";
import type { SisterIconName } from "@/lib/assets";

const items: { icon: SisterIconName; text: string }[] = [
  { icon: "hat", text: "Robione ręcznie" },
  { icon: "parcel", text: "Kup bezpiecznie przez Vinted" },
  { icon: "yarn", text: "Możliwy własny kolor" },
];

/**
 * Three honest facts, no numbers, no stars, no boxes.
 * Desktop/tablet: one row with sister's icons and thin hand-drawn ticks between.
 * Mobile: three ticked lines.
 */
export function TrustStrip() {
  return (
    <section aria-label="Najważniejsze w skrócie" className="relative">
      <div className="page-container">
        <ul className="flex flex-col gap-3.5 pt-2 pb-14 md:flex-row md:items-center md:justify-between md:gap-0 md:py-6 lg:py-8">
          {items.map((item, i) => (
            <li key={item.icon} className="relative flex items-center gap-3 md:flex-1 md:justify-center md:gap-4">
              {i > 0 ? <SeparatorTick className="absolute top-1/2 left-0 hidden -translate-y-1/2 md:block" /> : null}
              <TickMark className="shrink-0 text-sea-deep md:hidden" />
              <SisterIcon name={item.icon} size={46} className="hidden shrink-0 text-bark md:block" />
              <span className="text-[1.0625rem] font-medium text-ink md:text-base lg:text-[1.0625rem]">{item.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Thin hand-drawn upright stroke between items (a pen tick, not a border). */
function SeparatorTick({ className = "" }: { className?: string }) {
  return (
    <svg width="10" height="38" viewBox="0 0 10 38" fill="none" aria-hidden="true" className={className}>
      <path d="M5.6 2.2c-.9 6.2-1.3 12.7-.9 19.4.3 4.8.4 9.4-.2 14.2" stroke="var(--kraft-line)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Hand-drawn check mark for the mobile list. */
function TickMark({ className = "" }: { className?: string }) {
  return (
    <svg width="22" height="20" viewBox="0 0 22 20" fill="none" aria-hidden="true" className={className}>
      <path
        d="M2.6 10.9c1.8 1.4 3.6 3.2 5.2 5.6 2.8-5.4 6.6-10 11.6-13.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
