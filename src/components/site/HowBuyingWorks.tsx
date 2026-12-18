import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StitchDivider } from "@/components/site/StitchDivider";
import { assets } from "@/lib/assets";

/**
 * "Jak kupić": three plain steps, then how paying through Vinted works.
 * Desktop: three columns; step 3 carries the F6 parcel photo, the Vinted
 * note sits under steps 1–2. Mobile: compact numbered lines, no photo.
 */
const steps = [
  {
    title: "Wybierz rzecz",
    text: "Każda jest jedna. Jeśli ją widzisz na stronie, jest dostępna.",
  },
  {
    title: "Kliknij „Kup na Vinted”",
    text: "Przejdziesz do ogłoszenia i zapłacisz bezpiecznie przez Vinted.",
  },
  {
    title: "Mama pakuje i wysyła",
    text: "Owija rzecz w szary papier i nadaje paczkę dostawą, którą wybierzesz w Vinted.",
  },
] as const;

export function HowBuyingWorks() {
  return (
    <section id="jak-kupic" aria-labelledby="jak-kupic-title" className="section bg-paper">
      <div className="page-container">
        <SectionHeading id="jak-kupic-title" kicker="prosto i bezpiecznie">
          Jak kupić
        </SectionHeading>

        <div className="mt-8 grid gap-y-8 md:mt-12 md:grid-cols-3 md:gap-x-[var(--grid-gap)] md:gap-y-10">
          <ol className="grid gap-5 md:col-span-3 md:grid-cols-3 md:gap-x-[var(--grid-gap)]">
            {steps.map((step, i) => (
              <li
                key={step.title}
                className="grid grid-cols-[3rem_1fr] content-start items-start gap-x-3 md:grid-cols-1 md:gap-x-0"
              >
                <StepNumeral n={i + 1} />
                <div className="md:mt-5">
                  <h3 className="t-h3">{step.title}</h3>
                  <p className="mt-1 text-ink-soft md:mt-2 md:max-w-[30ch]">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          {/* Vinted payment note under steps 1–2; parcel photo under step 3 */}
          <div className="md:col-span-2 md:pt-2">
            <VintedNote />
          </div>
          <figure className="hidden md:col-start-3 md:row-start-2 md:block">
            <PlaceholderImage
              src={assets.photos.parcel}
              alt="Paczka zawinięta w szary papier, gotowa do wysyłki"
              ratio="4 / 3"
              shot="F6"
              label="paczka w szarym papierze"
              tone="mist"
              sizes="(min-width: 1024px) 360px, 33vw"
              className="shadow-warm-sm"
            />
            <figcaption className="t-hand mt-3 text-[1.0625rem] lg:text-[1.125rem]">
              krok 3: paczka w drodze do Ciebie
            </figcaption>
          </figure>
        </div>
      </div>

      <div className="page-container mt-14 md:mt-20">
        <StitchDivider tone="sea" />
      </div>
    </section>
  );
}

function VintedNote() {
  return (
    <div className="relative max-w-[38rem] border-l-2 border-dashed border-kraft-line pl-5 md:pl-7">
      <h3 className="t-h3">Płacisz w Vinted, nie na tej stronie</h3>
      <div className="mt-3 space-y-3 text-ink-soft">
        <p>
          Ta strona nie przyjmuje płatności i nie prosi o dane karty. Za rzecz płacisz w aplikacji albo na stronie
          Vinted, tak samo jak przy każdym innym zakupie tam. Koszt dostawy i opłatę Vinted zobaczysz w
          podsumowaniu, zanim zapłacisz.
        </p>
        <p>
          Zakup jest objęty <strong className="font-semibold text-ink">Ochroną Kupujących Vinted</strong>. Jeśli
          paczka nie dotrze albo rzecz nie będzie zgodna z opisem, sprawą zajmuje się Vinted. Aktualne zasady i
          szczegóły opisuje Vinted w swoim Centrum pomocy.
        </p>
      </div>
    </div>
  );
}

/** Big Brygada numeral with a short hand-drawn underline in bark. */
function StepNumeral({ n }: { n: number }) {
  const swoosh = [
    "M2 7.5c9-2.6 19-3.4 30-1.8",
    "M2.5 6.2c10.5-2.2 19.8-1.6 29.5.4",
    "M2 7c8.4-3 20.5-3.1 30-.9",
  ][(n - 1) % 3];
  return (
    <span className="relative inline-block w-fit leading-none" aria-hidden="true">
      <span className="font-serif text-[2.5rem] font-medium italic leading-none text-sea-deep tabular md:text-[4.25rem]">
        {n}
      </span>
      <svg
        viewBox="0 0 34 10"
        className="absolute -bottom-1.5 left-[-2px] h-2 w-9 md:-bottom-2 md:h-2.5 md:w-14"
        preserveAspectRatio="none"
      >
        <path d={swoosh} fill="none" stroke="var(--bark)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}
