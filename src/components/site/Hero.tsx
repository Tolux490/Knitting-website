import { siteConfig } from "@/config/site";
import { assets } from "@/lib/assets";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { Przyklad } from "@/components/ui/Przyklad";
import { HatLine } from "./HatLine";
import { HeadlineReveal } from "./HeadlineReveal";

const HEADLINE = ["Czapki i szaliki", "robione ręcznie,", "oczko po oczku."] as const;

/** "1 godziny" / "3 godziny" / "6 godzin" (Polish plural for hours). */
function godzin(n: number) {
  const tens = n % 100;
  const ones = n % 10;
  if (n === 1) return "godziny";
  if (ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)) return "godziny";
  return "godzin";
}

/**
 * HERO. The page's only <h1>.
 * Mobile: words first (hat, kicker, headline, one paragraph, both buttons all
 * fit in the first screen at 360×640), then mum's hands photo.
 * Desktop: words left, photo right in a slightly turned paper frame.
 * The hat's loose end ([data-thread-start]) is where the page thread begins.
 */
export function Hero() {
  const hours = siteConfig.hoursPerHat;
  return (
    <section aria-labelledby="hero-title" className="relative">
      <div className="page-container grid items-center gap-x-14 gap-y-12 pt-5 pb-16 sm:pt-8 lg:grid-cols-12 lg:pt-12 lg:pb-[calc(var(--section-y)*0.85)]">
        <div className="lg:col-span-7">
          <div className="flex items-end gap-3 lg:gap-4">
            <HatLine className="w-[82px] shrink-0 sm:w-[100px] lg:w-[148px]" />
            <p className="t-hand pb-1 lg:pb-2">ręcznie, w Polsce</p>
          </div>

          <h1 id="hero-title" className="t-h1 mt-3 max-w-[15ch] lg:mt-5">
            <HeadlineReveal lines={HEADLINE} />
          </h1>

          <p className="t-lead text-measure mt-4 lg:mt-6">
            Każdą rzecz robię sama, od pierwszego do ostatniego oczka, przy jednym stole. Robię jedną sztukę naraz, więc żadne
            dwie nie są identyczne.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 lg:mt-8">
            <a href="#dostepne" className="btn btn-primary" data-hero-cta="">
              Zobacz dostępne
            </a>
            <a href="#na-zamowienie" className="btn btn-secondary">
              Zamów kolor
            </a>
          </div>

          <p className="t-small mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
            <span>
              Na jedną czapkę idzie około{" "}
              <span className="tabular font-semibold text-ink-soft">{hours ?? "[X]"}</span> {godzin(hours ?? 5)} pracy.
            </span>
            {hours === null ? <Przyklad /> : null}
          </p>
        </div>

        <div className="lg:col-span-5">
          <HeroPhotoFrame />
        </div>
      </div>
    </section>
  );
}

/** F1 photo in a kraft paper frame, turned 1.5°, held by a strip of paper tape. */
function HeroPhotoFrame() {
  return (
    <figure className="relative mx-auto w-[92%] max-w-[460px] rotate-[1.5deg] lg:w-full">
      <div className="border border-kraft-deep bg-kraft p-2.5 shadow-warm-md sm:p-3.5">
        <PlaceholderImage
          src={assets.photos.heroHands}
          alt="Ręce przy drutach, w świetle z okna"
          ratio="4 / 5"
          shot="F1"
          label="ręce przy drutach, światło z okna"
          tone="mist"
          priority
          sizes="(min-width: 1024px) 460px, 92vw"
        />
      </div>
      {/* paper tape holding the photo, torn at both ends */}
      <span
        aria-hidden="true"
        className="absolute -top-3.5 left-1/2 h-7 w-28 -translate-x-1/2 -rotate-[4deg] bg-kraft-deep/85 shadow-warm-sm"
        style={{
          clipPath:
            "polygon(0 8%, 6% 0, 12% 10%, 20% 2%, 30% 6%, 42% 0, 55% 7%, 68% 1%, 80% 8%, 90% 0, 100% 6%, 97% 50%, 100% 94%, 91% 100%, 80% 92%, 66% 100%, 52% 93%, 38% 100%, 25% 94%, 12% 100%, 3% 93%, 0 50%)",
        }}
      />
    </figure>
  );
}
