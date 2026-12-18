import Link from "next/link";
import { siteConfig } from "@/config/site";
import { LogoMark } from "./LogoMark";
import { MobileMenu } from "./MobileMenu";
import { RunningStitch } from "./RunningStitch";
import { navLinks, vintedProfileLink } from "./nav";

/**
 * Site header. Calm and NOT sticky: it scrolls away with the page.
 * A hand-sewn running stitch replaces the usual grey border.
 * Desktop (≥1024): logo · five links · outlined "Zobacz na Vinted".
 * Below that: logo · "Menu" button opening a full-screen paper panel.
 * Shared by the homepage and the legal pages.
 */
export function Header() {
  const vinted = vintedProfileLink();
  return (
    <header className="relative">
      <div className="page-container flex h-[var(--header-h)] items-center justify-between gap-6">
        <Link href="/" className="-my-2 flex min-h-12 items-center rounded-sm py-2" aria-label={`${siteConfig.shopName}, strona główna`}>
          <span className="lg:hidden">
            <LogoMark size={44} />
          </span>
          <span className="hidden lg:block">
            <LogoMark size={54} />
          </span>
        </Link>

        <nav aria-label="Główna nawigacja" className="hidden lg:block">
          <ul className="flex items-center gap-6 xl:gap-10">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="link-scribble inline-flex min-h-12 items-center text-[0.9375rem] font-medium whitespace-nowrap text-ink xl:text-[0.9688rem]">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          <a
            href={vinted.href}
            title={vinted.title}
            className="btn btn-secondary min-h-11! px-4! py-2! text-[0.9375rem]! max-lg:hidden!"
            {...(vinted.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            Zobacz na Vinted
            {vinted.external ? <span className="sr-only"> (otwiera się w nowej karcie)</span> : null}
          </a>
          <MobileMenu />
        </div>
      </div>
      <div className="page-container">
        <RunningStitch tone="bark" opacity={0.6} />
      </div>
    </header>
  );
}
