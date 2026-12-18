import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { Przyklad } from "@/components/ui/Przyklad";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { assets } from "@/lib/assets";

/**
 * "Włóczka i pielęgnacja": soft mist band. Three short blocks
 * (Skład / Pielęgnacja / Ręczna robota) and the F5 close-up, square.
 */
export function YarnCare() {
  return (
    <section id="pielegnacja" aria-labelledby="pielegnacja-title" className="section bg-mist">
      <div className="page-container">
        <div className="grid gap-y-10 md:grid-cols-12 md:gap-x-[var(--grid-gap)]">
          <div className="md:col-span-8">
            <SectionHeading id="pielegnacja-title" kicker="żeby długo grzała">
              Włóczka i pielęgnacja
            </SectionHeading>

            <div className="mt-8 grid gap-8 sm:grid-cols-2 md:mt-12 lg:grid-cols-3 lg:gap-x-8">
              <CareBlock title="Skład">
                <p>
                  Robię z różnych włóczek, zależnie od tego, co akurat mam. Dlatego skład podaję przy każdej rzeczy
                  osobno.
                </p>
                <p className="mt-2 text-ink-soft">
                  np. 47% moher, 31% wełna merino, 22% poliamid <Przyklad />
                </p>
              </CareBlock>

              <CareBlock title="Pielęgnacja">
                <p>
                  Pierz ręcznie w chłodnej wodzie. Nie wykręcaj, tylko odciśnij w ręczniku. Susz na płasko, z dala
                  od kaloryfera.
                </p>
                <p className="t-hand mt-2 text-[1.0625rem] text-bark-deep lg:text-[1.125rem]">
                  do potwierdzenia dla każdej włóczki
                </p>
              </CareBlock>

              <CareBlock title="Ręczna robota" className="sm:col-span-2 lg:col-span-1">
                <p>
                  Drobne różnice w oczkach są normalne. To znak, że rzecz zrobił człowiek, a nie maszyna.
                </p>
              </CareBlock>
            </div>
          </div>

          <div className="md:col-span-4 md:self-end">
            <PlaceholderImage
              src={assets.photos.yarnCloseup}
              alt="Włóczka z bliska, z etykietą składu"
              ratio="1 / 1"
              shot="F5"
              label="włóczka z bliska, etykieta"
              tone="paper"
              sizes="(min-width: 1024px) 360px, (min-width: 768px) 33vw, 100vw"
              className="mx-auto max-w-[18rem] rotate-[1deg] shadow-warm-md md:max-w-none"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function CareBlock({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <RunningStitch />
      <h3 className="t-h3 mt-3">{title}</h3>
      <div className="mt-2 text-ink">{children}</div>
    </div>
  );
}

/** Four short running stitches in sea blue: a quiet marker above each block. */
function RunningStitch() {
  return (
    <svg viewBox="0 0 64 6" width="64" height="6" aria-hidden="true" className="block">
      <path
        d="M1.5 3.4l9-.6M17.2 2.9l9.3.3M33 3.3l8.8-.5M48.4 2.8l9.1.4"
        fill="none"
        stroke="var(--sea)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
