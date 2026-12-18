import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { Przyklad } from "@/components/ui/Przyklad";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SisterAssetPlaceholder } from "@/components/ui/SisterAssetPlaceholder";
import { assets } from "@/lib/assets";
import { ReadMore } from "./meet-mum/ReadMore";

/**
 * "Poznaj mamę": story left, F2 photo right on desktop; heading, photo, story on mobile.
 * Story text is a placeholder in mum's voice until she records her own words.
 * Mobile shows the first two sentences + "Czytaj dalej".
 */
export function MeetMum() {
  return (
    <section id="o-mamie" aria-labelledby="o-mamie-title" className="section bg-paper">
      <div className="page-container">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-y-8 md:grid-cols-12 md:gap-x-[var(--grid-gap)] md:gap-y-0">
          <SectionHeading
            id="o-mamie-title"
            kicker="o mamie"
            className="md:col-span-6 md:row-start-1 md:self-end"
          >
            Poznaj mamę
          </SectionHeading>

          <div className="md:col-span-5 md:col-start-8 md:row-span-2 md:row-start-1 md:self-center">
            <div className="relative mx-auto max-w-[22rem] md:max-w-none">
              <div aria-hidden="true" className="absolute inset-0 -translate-x-3 translate-y-3 -rotate-[1.6deg] bg-kraft" />
              <PlaceholderImage
                src={assets.photos.mumAtTable}
                alt="Mama przy stole z drutami w rękach"
                ratio="4 / 5"
                shot="F2"
                label="mama przy stole z drutami, twarz nie jest konieczna"
                tone="mist"
                sizes="(min-width: 1024px) 440px, (min-width: 768px) 40vw, 100vw"
                className="relative rotate-[0.8deg] shadow-warm-md"
              />
            </div>
          </div>

          <div className="md:col-span-6 md:row-start-2 md:self-start">
            <div className="t-lead text-measure md:mt-5">
              <ReadMore
                intro="Robię na drutach od lat. Każdą czapkę zaczynam od wyboru włóczki, a kończę na pomponie, który przyszywam ręcznie."
                rest="Nie robię serii. Robię jedną rzecz, a potem następną. Dlatego każda rzecz na tej stronie jest tylko jedna."
                badge={<Przyklad />}
              />
            </div>

            <p className="mt-8 max-w-[22ch] font-serif text-[1.625rem] leading-[1.25] font-medium text-ink italic md:text-[2rem]">
              Ja dziergam. Córka rysuje. Syn zbudował tę stronę.
            </p>

            <SisterAssetPlaceholder
              src={null}
              label="mama przy stole z drutami"
              width={300}
              height={150}
              className="mt-8 -rotate-[1.2deg]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
