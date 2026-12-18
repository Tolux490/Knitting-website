import { assets } from "@/lib/assets";

/**
 * "SPRZEDANE" stamp. TEMPORARY circular brown stamp drawn in code, slightly
 * rotated, until sister's stamp exists at public/assets/sister/sold-stamp.svg.
 * Static art only: the slam-in animation lives in the product tag.
 */
export function SoldStampArt({ size = 150, className = "" }: { size?: number; className?: string }) {
  if (assets.sister.soldStamp) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={assets.sister.soldStamp} alt="" width={size} height={size} className={className} />;
  }
  return (
    <svg
      viewBox="0 0 160 160"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      data-placeholder="sold-stamp"
    >
      <defs>
        <path id="stamp-arc-top" d="M30 82a50 50 0 0 1 100 0" />
        <path id="stamp-arc-bottom" d="M36 92a46 46 0 0 0 88 0" />
        {/* Tiny ink texture so it reads as a rubber stamp, not a vector badge */}
        <filter id="stamp-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.85 1.32" result="mask" />
          <feComposite in="SourceGraphic" in2="mask" operator="in" />
        </filter>
      </defs>
      <g filter="url(#stamp-ink)" fill="none" stroke="var(--bark)" strokeLinecap="round">
        <path d="M80 8.5c39.8-.6 71.3 31.2 71.6 71.2.3 40.1-31.6 72.2-71.4 71.8C40.4 151 8.3 119.6 8.6 79.6 8.9 40 40.6 9.1 80 8.5z" strokeWidth="4" />
        <path d="M80 19.8c33.4-.3 59.8 26.6 60 60.1.2 33.6-26.6 60.3-60.1 60.1-33.2-.2-59.8-26.9-59.6-60.3.2-33.2 26.6-59.6 59.7-59.9z" strokeWidth="1.6" />
        <path d="M22 68.5c38.5-3.2 77.5-3.4 116.4-.3M22.4 93.7c38.6 3 77.4 2.9 115.8-.4" strokeWidth="1.8" />
      </g>
      <g filter="url(#stamp-ink)" fill="var(--bark)">
        <text
          x="80"
          y="88.5"
          textAnchor="middle"
          fontFamily="var(--font-serif)"
          fontWeight="600"
          fontSize="21"
          letterSpacing="2.2"
        >
          SPRZEDANE
        </text>
        <text fontFamily="var(--font-hand)" fontSize="11.5" letterSpacing="1">
          <textPath href="#stamp-arc-top" startOffset="50%" textAnchor="middle">
            ręcznie robione
          </textPath>
        </text>
        <text fontFamily="var(--font-hand)" fontSize="11.5" letterSpacing="1">
          <textPath href="#stamp-arc-bottom" startOffset="50%" textAnchor="middle">
            ma nowy dom
          </textPath>
        </text>
      </g>
    </svg>
  );
}
