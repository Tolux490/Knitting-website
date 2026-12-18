import Link from "next/link";
import { cacheLife } from "next/cache";
import { siteConfig } from "@/config/site";
import { YarnBallArt } from "@/components/art/YarnBallArt";
import { RunningStitch } from "./RunningStitch";

/** Copyright year. `new Date()` must live in a cache scope with Cache Components on. */
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

type ContactRow = { label: string; value: string | null; href: string | null; external: boolean };

function contactRows(): ContactRow[] {
  const { vintedProfileUrl, instagramHandle, email } = siteConfig.contact;
  return [
    {
      label: "Vinted",
      value: vintedProfileUrl ? "profil sklepu" : null,
      href: vintedProfileUrl,
      external: true,
    },
    {
      label: "Instagram",
      value: instagramHandle ? `@${instagramHandle}` : null,
      href: instagramHandle ? `https://www.instagram.com/${instagramHandle}/` : null,
      external: true,
    },
    {
      label: "E-mail",
      value: email,
      href: email ? `mailto:${email}` : null,
      external: false,
    },
  ];
}

/**
 * CONTACT + FOOTER (id="kontakt"). Works on the homepage and the legal pages.
 * The page thread ends here, wound into the big yarn ball ([data-thread-end]).
 * Contact rows are big tap targets; missing contacts show a visible
 * "[do uzupełnienia]" note, never a broken link. No phone number, by design.
 */
export async function Footer() {
  const year = await currentYear();
  return (
    <footer id="kontakt" aria-labelledby="kontakt-title" className="relative mt-8 bg-kraft lg:mt-12">
      <div className="page-container pt-3">
        <RunningStitch tone="bark" opacity={0.55} />
      </div>

      <div className="page-container grid gap-x-16 gap-y-12 pt-12 pb-14 lg:grid-cols-12 lg:pt-20 lg:pb-20">
        {/* left: the yarn ball where the thread ends, shop name */}
        <div className="lg:col-span-5">
          <div className="flex items-end gap-4">
            <span className="relative z-10 block w-[96px] shrink-0 lg:w-[132px]">
              <YarnBallArt color="var(--sea)" size={132} className="block h-auto w-full" />
              <span data-thread-end="" className="absolute top-1/2 left-[46%] size-0" />
            </span>
            <p className="t-hand max-w-[16ch] pb-2 text-[0.9375rem] leading-snug opacity-80 lg:text-base">
              miejsce na rysunek: kłębek, w którym kończy się nitka
            </p>
          </div>
          <p className="mt-8 font-serif text-[1.625rem] leading-tight font-semibold text-ink lg:text-[1.875rem]">
            {siteConfig.shopName}
          </p>
          <p className="mt-2 text-ink-soft">{siteConfig.tagline}</p>
        </div>

        {/* right: contact rows */}
        <div className="lg:col-span-7">
          <p className="t-hand mb-1.5">napisz, zapytaj</p>
          <h2 id="kontakt-title" className="t-h2">
            Kontakt
          </h2>
          <p className="mt-3 max-w-[46ch] text-ink-soft">
            Pytanie o rozmiar, kolor albo zamówienie? Napisz w jednym z tych miejsc.
          </p>
          <ul className="mt-6 lg:mt-8">
            {contactRows().map((row) => (
              <li key={row.label} className="relative">
                <ContactRowView row={row} />
                <HandRule />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="page-container">
        <RunningStitch tone="bark" opacity={0.4} />
        <div className="flex flex-col gap-3 py-7 text-[0.9375rem] text-ink-soft sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="tabular">© {year}</span> {siteConfig.shopName}
          </p>
          <ul className="flex flex-wrap gap-x-7 gap-y-1">
            <li>
              <Link href="/polityka-prywatnosci" className="link-scribble inline-flex min-h-12 items-center">
                Polityka prywatności
              </Link>
            </li>
            <li>
              <Link href="/regulamin" className="link-scribble inline-flex min-h-12 items-center">
                Regulamin
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

function ContactRowView({ row }: { row: ContactRow }) {
  const inner = (
    <>
      <span className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-5">
        <span className="w-28 shrink-0 font-serif text-[1.25rem] font-semibold text-ink lg:text-[1.375rem]">{row.label}</span>
        {row.value ? (
          <span className="truncate text-ink-soft">{row.value}</span>
        ) : (
          <span className="font-hand text-[1.0625rem] text-bark">[do uzupełnienia]</span>
        )}
      </span>
      {row.href ? <ArrowDrawn /> : null}
    </>
  );
  const rowClass = "flex min-h-[72px] items-center justify-between gap-4 py-3";
  if (!row.href) return <div className={rowClass}>{inner}</div>;
  return (
    <a
      href={row.href}
      className={`${rowClass} group text-ink transition-colors hover:text-sea-deep`}
      {...(row.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {inner}
      {row.external ? <span className="sr-only"> (otwiera się w nowej karcie)</span> : null}
    </a>
  );
}

/** Sister-ish arrow, drawn in one go with a slightly uneven head. */
function ArrowDrawn() {
  return (
    <svg
      width="34"
      height="18"
      viewBox="0 0 34 18"
      fill="none"
      stroke="var(--sea-deep)"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none"
    >
      <path d="M2.2 9.6c5.4-.9 11.1-1.3 17.2-1.1 3.6.1 7.2.4 11.1.9" />
      <path d="M24.4 3.2c2.3 2.2 4.4 4.1 6.3 6.3-2.4 1.7-4.6 3.6-6.6 5.6" />
    </svg>
  );
}

/** A pencil rule under each row: almost straight, never perfectly. */
function HandRule() {
  return (
    <svg aria-hidden="true" className="block h-1.5 w-full" viewBox="0 0 400 6" preserveAspectRatio="none">
      <path
        d="M1 3.4C70 2.2 140 4.1 210 3.1 280 2.2 340 3.9 399 2.8"
        fill="none"
        stroke="var(--kraft-line)"
        strokeWidth="1.4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
