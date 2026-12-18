import { siteConfig } from "@/config/site";
import { assets } from "@/lib/assets";

/**
 * Logo + shop name. Until sister's logo exists at public/assets/sister/logo.svg
 * this draws an intentional placeholder: a slightly uneven dashed circle (as if
 * drawn with a bark-brown pen) with "logo siostry" handwritten inside.
 * As soon as her file exists the manifest picks it up and it replaces the circle.
 */
export function LogoMark({ size = 52, className = "" }: { size?: number; className?: string }) {
  const logo = assets.sister.logo;
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {logo ? (
        // Sister's art is a static SVG: plain <img> keeps it crisp and cheap.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" width={size} height={size} className="shrink-0" />
      ) : (
        <span
          className="relative inline-flex shrink-0 items-center justify-center"
          style={{ width: size, height: size }}
          aria-hidden="true"
          data-placeholder="sister-logo"
        >
          <svg viewBox="0 0 60 60" width={size} height={size} className="absolute inset-0" fill="none">
            <path
              d="M30.6 3.4c14.9-.3 26.4 11.8 26.1 26.9-.3 14.6-12.1 26.2-26.6 26.1C15.2 56.3 3.3 44.6 3.5 29.6 3.7 15 15.6 3.7 30.6 3.4z"
              stroke="var(--bark)"
              strokeWidth="1.5"
              strokeDasharray="4.2 3.4"
              strokeLinecap="round"
            />
            {/* the pen overshoots where the circle closes, like a quick hand sketch */}
            <path d="M27.2 3.8c2.6-.5 5.8-.6 8.4-.1" stroke="var(--bark)" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="font-hand relative text-center text-[0.6875rem] leading-[1.05] text-bark">
            logo
            <br />
            siostry
          </span>
        </span>
      )}
      <span className="font-serif text-[1.25rem] leading-none font-semibold whitespace-nowrap tracking-[-0.01em] text-ink lg:text-[1.375rem]">
        {siteConfig.shopName}
      </span>
    </span>
  );
}
