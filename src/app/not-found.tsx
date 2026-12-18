import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { YarnBallArt } from "@/components/art/YarnBallArt";

/* 404. Next adds <meta name="robots" content="noindex"> to 404 responses itself. */
export const metadata: Metadata = {
  title: "Nie ma takiej strony",
  // Do not inherit the layout's canonical "/" on a 404.
  alternates: { canonical: null },
};

export default function NotFound() {
  return (
    <div className="relative">
      <a href="#tresc" className="skip-link">
        Przejdź do treści
      </a>
      <Header />
      <main id="tresc" tabIndex={-1} className="outline-none">
        <section aria-labelledby="nie-znaleziono" className="page-container section">
          <div className="mx-auto flex text-measure flex-col items-center text-center">
            <LooseThread />
            <p className="t-hand mt-6 mb-2">błąd 404</p>
            <h1 id="nie-znaleziono" className="t-h1">
              Tej strony nie ma.
            </h1>
            <p className="t-lead mt-4">
              Może zgubiła się nitka. Wróć na stronę główną, tam wszystko jest na swoim miejscu.
            </p>
            <div className="mt-10 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Link href="/" className="btn btn-primary">
                Wróć na stronę główną
              </Link>
              <Link href="/#dostepne" className="btn btn-secondary">
                Zobacz dostępne
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

/** A yarn ball whose thread wanders off and ends loose. Decorative. */
function LooseThread() {
  return (
    <div className="relative flex items-end" aria-hidden="true">
      <YarnBallArt size={72} />
      <svg viewBox="0 0 160 60" width="160" height="60" className="-ml-2 mb-1 overflow-visible" fill="none">
        <path
          d="M2 50 C 22 58, 36 40, 52 46 S 78 60, 92 44 C 102 33, 116 30, 126 38 C 134 44, 142 40, 146 33"
          stroke="var(--sea)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* frayed loose end */}
        <path
          d="M146 33 l 6 -6 M146 33 l 8 -2 M146 33 l 5 -8"
          stroke="var(--sea)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
