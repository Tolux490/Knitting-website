import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { siteConfig } from "@/config/site";

/**
 * Shared editorial layout for the legal pages (polityka prywatności, regulamin):
 * Header, one narrow reading column, Brygada headings, a calm kraft note at the
 * top that lists what still has to be filled in, Footer.
 *
 * Anything unknown is rendered with <Fill>: visible bark text in brackets, so
 * nobody can mistake a placeholder for a real fact.
 */

/** Visible placeholder, e.g. <Fill>[adres do korespondencji]</Fill>. */
export function Fill({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-[2px] bg-kraft px-[0.2em] font-medium text-bark [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">
      {children}
    </span>
  );
}

/** Config value or a visible placeholder when it is null / still "[...]". */
export function ConfigValue({ value, fallback }: { value: string | null; fallback: string }) {
  if (!value || /^\[.*\]$/.test(value.trim())) return <Fill>{value?.trim() || fallback}</Fill>;
  return <>{value}</>;
}

/** Contact e-mail from config as a link, or a visible placeholder. */
export function ContactEmail() {
  const email = siteConfig.contact.email;
  if (!email) return <Fill>[adres e-mail do kontaktu, do uzupełnienia]</Fill>;
  return (
    <a className="text-link" href={`mailto:${email}`}>
      {email}
    </a>
  );
}

/** All public contact channels that exist; placeholders for the rest. */
export function ContactList() {
  const { instagramHandle, vintedProfileUrl } = siteConfig.contact;
  const ig = instagramHandle?.replace(/^@/, "");
  return (
    <LegalList>
      <li>
        E-mail: <ContactEmail />
      </li>
      <li>
        Instagram:{" "}
        {ig ? (
          <a className="text-link" href={`https://www.instagram.com/${encodeURIComponent(ig)}/`} rel="noopener noreferrer" target="_blank">
            @{ig}
          </a>
        ) : (
          <Fill>[profil na Instagramie, do uzupełnienia]</Fill>
        )}
      </li>
      <li>
        Vinted:{" "}
        {vintedProfileUrl ? (
          <a className="text-link" href={vintedProfileUrl} rel="noopener noreferrer" target="_blank">
            profil na Vinted
          </a>
        ) : (
          <Fill>[link do profilu na Vinted, do uzupełnienia]</Fill>
        )}
      </li>
    </LegalList>
  );
}

export function LegalList({ children, ordered = false }: { children: React.ReactNode; ordered?: boolean }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={`${ordered ? "list-decimal" : "list-disc"} space-y-2 pl-6 marker:text-bark`}>{children}</Tag>
  );
}

/** One numbered section with its own heading (section aria-labelledby). */
export function LegalSection({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  const headingId = `${id}-tytul`;
  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-6 border-t border-kraft-line pt-8">
      <h2 id={headingId} className="t-h3 mb-4 flex gap-3">
        <span className="tabular text-bark" aria-hidden="true">
          {number}
        </span>
        <span>{title}</span>
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function LegalPage({
  kicker,
  title,
  intro,
  placeholders,
  children,
}: {
  kicker: string;
  title: string;
  intro: React.ReactNode;
  /** What Antoni / mum still have to fill in before publishing. */
  placeholders: React.ReactNode[];
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <a href="#tresc" className="skip-link">
        Przejdź do treści
      </a>
      <Header />
      <main id="tresc" tabIndex={-1} className="outline-none">
        <article className="page-container section">
          <div className="mx-auto text-measure">
            <p className="mb-8">
              <Link href="/" className="text-link">
                <span aria-hidden="true">← </span>Strona główna
              </Link>
            </p>

            <header className="mb-10">
              <p className="t-hand mb-2">{kicker}</p>
              <h1 className="t-h1">{title}</h1>
              <p className="mt-4 text-ink-soft">
                Ostatnia aktualizacja:{" "}
                <span className="tabular">
                  <ConfigValue value={siteConfig.legal.lastUpdated} fallback="[data]" />
                </span>
              </p>
            </header>

            <aside
              aria-labelledby="szablon-tytul"
              className="mb-12 rounded-[3px] border border-kraft-line bg-kraft px-5 py-5 shadow-warm-sm sm:px-6"
            >
              <p id="szablon-tytul" className="font-semibold text-ink">
                Szablon do uzupełnienia. Przed publikacją sprawdź dane i treść (najlepiej z prawnikiem).
              </p>
              <p className="mt-3 text-ink-soft">
                Miejsca oznaczone tak: <Fill>[do uzupełnienia]</Fill> trzeba wypełnić albo potwierdzić. Na tej
                stronie:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-6 text-ink-soft marker:text-bark">
                {placeholders.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </aside>

            <div className="mb-12 t-lead">{intro}</div>

            <div className="space-y-12">{children}</div>

            <p className="mt-16 border-t border-kraft-line pt-8">
              <Link href="/" className="text-link">
                <span aria-hidden="true">← </span>Wróć na stronę główną
              </Link>
            </p>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
