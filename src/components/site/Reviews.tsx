import { siteConfig, type Review } from "@/config/site";
import { SectionHeading } from "@/components/ui/SectionHeading";

/**
 * "Opinie z Vinted". Hidden (renders nothing) until there are at least
 * siteConfig.minReviewsToShow real reviews in the config. Quotes are shown
 * word for word, buyer name shortened, no stars, no invented numbers.
 */
export function Reviews() {
  return (
    <ReviewsView
      reviews={siteConfig.reviews}
      minToShow={siteConfig.minReviewsToShow}
      profileUrl={siteConfig.contact.vintedProfileUrl}
    />
  );
}

export function ReviewsView({
  reviews,
  minToShow,
  profileUrl,
}: {
  reviews: readonly Review[];
  minToShow: number;
  profileUrl: string | null;
}) {
  if (reviews.length < minToShow) return null;

  return (
    <section id="opinie" aria-labelledby="opinie-title" className="section bg-paper">
      <div className="page-container">
        <SectionHeading id="opinie-title" kicker="od kupujących">
          Opinie z Vinted
        </SectionHeading>

        <ul className="mt-8 grid gap-6 md:mt-12 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {reviews.map((r, i) => (
            <li key={`${r.buyer}-${i}`}>
              <figure className="relative h-full border-t-2 border-dashed border-kraft-line pt-6">
                <QuoteMark />
                <blockquote className="mt-3 font-serif text-[1.1875rem] leading-[1.5] text-ink lg:text-[1.25rem]">
                  <p>{r.text}</p>
                </blockquote>
                <figcaption className="mt-4 text-ink-soft">
                  <span className="font-semibold text-ink">{r.buyer}</span>
                  {r.date ? <span>, {r.date}</span> : null}
                  <span className="t-small block">opinia z Vinted</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>

        <p className="mt-10">
          {profileUrl ? (
            <a href={profileUrl} target="_blank" rel="noopener noreferrer" className="text-link font-semibold">
              Zobacz wszystkie opinie na moim profilu Vinted
              <span className="sr-only"> (otwiera się w nowej karcie)</span>
            </a>
          ) : (
            <span className="text-ink-soft">
              Zobacz wszystkie opinie na moim profilu Vinted:{" "}
              <span className="text-bark-deep">[link do profilu Vinted, do uzupełnienia]</span>
            </span>
          )}
        </p>
      </div>
    </section>
  );
}

function QuoteMark() {
  return (
    <svg viewBox="0 0 40 28" width="34" height="24" aria-hidden="true" className="text-sea">
      <path
        d="M14.6 4.2C8.4 6.6 4.3 11.8 4.4 18.3c0 3.4 2.2 5.6 5 5.6 2.6 0 4.6-2 4.6-4.5 0-2.4-1.8-4.2-4.2-4.3.6-3.4 2.8-6.3 6-8.2zM33.4 4.2c-6.2 2.4-10.3 7.6-10.2 14.1 0 3.4 2.2 5.6 5 5.6 2.6 0 4.6-2 4.6-4.5 0-2.4-1.8-4.2-4.2-4.3.6-3.4 2.8-6.3 6-8.2z"
        fill="currentColor"
      />
    </svg>
  );
}
