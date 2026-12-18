import { Przyklad } from "@/components/ui/Przyklad";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FaqAccordion, type FaqItem } from "./faq/FaqAccordion";

/**
 * "Pytania". Answers are honest: anything mum has not confirmed yet is a
 * visible [placeholder] or marked przykład. Returns follow Vinted's rules;
 * no policy is invented here.
 */
function Todo({ children }: { children: React.ReactNode }) {
  return <span className="text-bark-deep">{children}</span>;
}

const items: FaqItem[] = [
  {
    q: "Ile trwa wysyłka?",
    a: (
      <p>
        Wysyłam w ciągu <span className="tabular">[X]</span> dni roboczych od zakupu na Vinted. <Przyklad /> Dostawa
        zgodnie z opcją wybraną w Vinted.
      </p>
    ),
  },
  {
    q: "Czy mogę zamówić inny kolor?",
    a: (
      <p>
        Tak. Napisz, jakiego koloru i rozmiaru szukasz, a sprawdzę, czy mam taką włóczkę. Wszystko zaczyna się od
        wiadomości:{" "}
        <a href="#na-zamowienie" className="text-link font-semibold">
          napisz w sprawie zamówienia
        </a>
        .
      </p>
    ),
  },
  {
    q: "Jak dobrać rozmiar czapki?",
    a: (
      <>
        <p>
          Weź miękką miarkę krawiecką i owiń nią głowę tuż nad brwiami i nad uszami, tam gdzie ma leżeć czapka.
          Wynik w centymetrach to obwód głowy. Rozmiar podaję przy każdej czapce, więc łatwo porównać.
        </p>
        <p className="mt-2">
          <Todo>[tabela rozmiarów do uzupełnienia]</Todo>
        </p>
      </>
    ),
  },
  {
    q: "Jak wygląda zwrot?",
    a: (
      <>
        <p>
          Kupujesz przez Vinted, więc zwroty i reklamacje odbywają się według zasad Vinted i jego Ochrony
          Kupujących. Jeśli coś jest nie tak, napisz do mnie w wiadomości na Vinted.
        </p>
        <p className="mt-2">
          <Todo>[szczegóły do potwierdzenia z mamą]</Todo>
        </p>
      </>
    ),
  },
  {
    q: "Czy zapakujecie na prezent?",
    a: (
      <p>
        <Todo>[do potwierdzenia z mamą]</Todo>
      </p>
    ),
  },
];

export function FAQ() {
  return (
    <section id="pytania" aria-labelledby="pytania-title" className="section bg-paper">
      <div className="page-container">
        <div className="grid gap-y-8 md:grid-cols-12 md:gap-x-[var(--grid-gap)]">
          <div className="md:col-span-4">
            <SectionHeading id="pytania-title" kicker="zanim zapytasz">
              Pytania
            </SectionHeading>
            <p className="mt-4 max-w-[28ch] text-ink-soft">
              Nie ma tu Twojego pytania?{" "}
              <a href="#kontakt" className="text-link">
                Napisz do nas
              </a>
              .
            </p>
          </div>
          <div className="md:col-span-8">
            <FaqAccordion items={items} />
          </div>
        </div>
      </div>
    </section>
  );
}
