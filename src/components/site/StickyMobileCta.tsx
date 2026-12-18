"use client";

import { useEffect, useState } from "react";

/**
 * Mobile-only "Zobacz dostępne" bar, fixed to the bottom of the screen.
 * Visible only while the product section (#dostepne) is still below the
 * screen AND the hero's own "Zobacz dostępne" button is out of view (no
 * doubled button). Hidden as soon as the grid appears or has been passed,
 * so it never covers a "Kup na Vinted" button.
 * Respects the safe area (iPhone home bar). Reduced motion: no slide.
 */
export function StickyMobileCta() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let sectionBelow = false;
    let heroCtaVisible = true;
    let io: IntersectionObserver | null = null;
    let mo: MutationObserver | null = null;
    const update = () => setShow(sectionBelow && !heroCtaVisible);

    const watch = (section: Element) => {
      io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.target === section) {
            // below = not on screen yet and its top is under the viewport
            sectionBelow = !e.isIntersecting && e.boundingClientRect.top > 0;
          } else {
            heroCtaVisible = e.isIntersecting;
          }
        }
        update();
      });
      io.observe(section);
      const heroCta = document.querySelector("[data-hero-cta]");
      if (heroCta) io.observe(heroCta);
      else heroCtaVisible = false;
    };

    // The product section streams in (Suspense): wait for it if it is not there yet.
    const section = document.getElementById("dostepne");
    if (section) {
      watch(section);
    } else {
      mo = new MutationObserver(() => {
        const found = document.getElementById("dostepne");
        if (found) {
          mo?.disconnect();
          watch(found);
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
    return () => {
      io?.disconnect();
      mo?.disconnect();
    };
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-kraft-deep bg-paper/95 px-4 pt-3 shadow-warm-md transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none md:hidden ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"
      }`}
      style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
      inert={!show}
    >
      <a href="#dostepne" className="btn btn-primary btn-block">
        Zobacz dostępne
      </a>
    </div>
  );
}
