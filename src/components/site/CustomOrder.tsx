import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { Przyklad } from "@/components/ui/Przyklad";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { assets } from "@/lib/assets";
import { isInquiryConfigured } from "@/lib/inquiry/send";
import { OrderStudio } from "./custom-order/OrderStudio";

/**
 * "Na zamówienie". Kraft band: F4 yarn-shelf photo left (desktop ≥1024, sticky;
 * tablet: landscape under the intro; phone: none),
 * heading, yarn-ball swatches, four steps and the inquiry form (sends an e-mail to mum).
 */
export function CustomOrder() {
  return (
    <section id="na-zamowienie" aria-labelledby="na-zamowienie-title" className="section scroll-mt-4 bg-kraft">
      <div className="page-container">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-[var(--grid-gap)] lg:grid-cols-12">
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-8">
              <div className="relative">
                {/* a second sheet of paper peeking out behind the photo */}
                <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 rotate-[1.4deg] bg-paper-deep shadow-warm-sm" />
                <PlaceholderImage
                  src={assets.photos.yarnColours}
                  alt="Moje włóczki ułożone na półce, w różnych kolorach"
                  ratio="4 / 5"
                  shot="F4"
                  label="włóczki na półce"
                  tone="paper"
                  sizes="(min-width: 1024px) 440px, 40vw"
                  className="relative -rotate-[0.6deg] shadow-warm-md"
                />
              </div>
              <p className="t-hand mt-6 max-w-[26ch]">z tych włóczek zrobię Twoją rzecz</p>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7 lg:pl-6">
            <SectionHeading id="na-zamowienie-title" kicker="na zamówienie">
              Twój kolor, Twój rozmiar
            </SectionHeading>
            <p className="t-lead mt-4 text-measure">
              Nie ma tu tego, czego szukasz? Napisz. Zrobię czapkę albo szalik w wybranym kolorze, specjalnie dla
              Ciebie.
            </p>

            {/* tablet: the shelf photo sits under the intro, smaller and landscape */}
            <PlaceholderImage
              src={assets.photos.yarnColours}
              alt="Moje włóczki ułożone na półce, w różnych kolorach"
              ratio="3 / 2"
              shot="F4"
              label="włóczki na półce"
              tone="paper"
              sizes="70vw"
              className="mt-8 hidden max-w-[34rem] -rotate-[0.6deg] shadow-warm-md md:block lg:hidden"
            />

            <OrderStudio steps={<OrderSteps />} canSend={isInquiryConfigured()} />
          </div>
        </div>
      </div>
    </section>
  );
}

function OrderSteps() {
  const steps: React.ReactNode[] = [
    "Napisz, czego szukasz.",
    "Wybierz kolor i rozmiar.",
    <>
      Powiem, z jakiej włóczki ją zrobię, i potwierdzę cenę oraz termin, około <span className="tabular">[X]</span> tygodni. <Przyklad />
    </>,
    "Gotową rzecz wystawię dla Ciebie na Vinted.",
  ];
  return (
    <div className="mt-10 md:mt-12">
      <h3 className="t-h3">Jak to wygląda</h3>
      <ol className="mt-4 space-y-3">
        {steps.map((step, i) => (
          <li key={i} className="grid grid-cols-[2.25rem_1fr] items-baseline gap-x-2">
            <span aria-hidden="true" className="font-serif text-[1.625rem] font-medium italic leading-none text-bark tabular">
              {i + 1}
            </span>
            <span className="text-ink">{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[0.9375rem] text-ink-soft">
        Rzecz na zamówienie kupujesz tak samo jak każdą inną: przez Vinted, z Ochroną Kupujących.
      </p>
    </div>
  );
}
