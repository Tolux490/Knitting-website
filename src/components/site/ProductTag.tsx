"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { SoldStampArt } from "@/components/art/SoldStampArt";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { Przyklad } from "@/components/ui/Przyklad";
import { formatHours, formatPrice } from "@/lib/format";
import { publicStatusLabel, type PublicProduct } from "@/lib/types";
import { Lightbox } from "./Lightbox";
import styles from "./ProductTag.module.css";

/* Geometry shared with ProductTag.module.css (keep in sync). */
const CUT = 26;
const HOLE_Y = 30;
const HOLE_R = 7;
const TILT_MAX = 4; // degrees
const SHADOW_REST = "translate3d(0, 9px, 0)";

/* ------------------------------------------------------------------ helpers */

/** Small deterministic PRNG so the wobble is the same on server and client. */
function seeded(seedText: string) {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Ink outline of the tag, drawn like a pen line: corners stay sharp and
 * fixed-size, long edges wander by well under a pixel.
 */
function wobblyTagPath(w: number, h: number, seed: string, amp = 0.75): string {
  const rand = seeded(seed);
  const j = (a: number) => (rand() * 2 - 1) * a;
  const corners: [number, number][] = [
    [CUT, 0.5],
    [w - CUT, 0.5],
    [w - 0.5, CUT],
    [w - 0.5, h - 0.5],
    [0.5, h - 0.5],
    [0.5, CUT],
  ].map(([x, y]) => [x + j(0.35), y + j(0.35)] as [number, number]);

  let d = `M${r1(corners[0][0])} ${r1(corners[0][1])}`;
  for (let i = 0; i < corners.length; i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[(i + 1) % corners.length];
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(2, Math.round(len / 64));
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const pts: [number, number][] = [];
    for (let k = 1; k < n; k++) {
      const t = k / n + j(0.12 / n);
      const off = j(amp);
      pts.push([ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off]);
    }
    const all: [number, number][] = [[ax, ay], ...pts, [bx, by]];
    // Quadratic smoothing through mid-points; ends land exactly on the corners.
    for (let k = 1; k < all.length - 1; k++) {
      const [px, py] = all[k];
      const [qx, qy] = all[k + 1];
      const end = k === all.length - 2 ? [qx, qy] : [(px + qx) / 2, (py + qy) / 2];
      d += ` Q${r1(px)} ${r1(py)} ${r1(end[0])} ${r1(end[1])}`;
    }
  }
  return `${d} Z`;
}

/* ------------------------------------------------------------------ TagShape */

/**
 * Cut-corner kraft paper tag with a punched hole and a sea-blue thread loop.
 * The paper itself is CSS (clip-path + mask), so it is correct before JS runs;
 * the ink outline is an SVG measured with ResizeObserver so the corners stay a
 * fixed size at any tag height.
 */
export function TagShape({
  seed,
  children,
  className = "",
  tiltRefs,
}: {
  seed: string;
  children: React.ReactNode;
  className?: string;
  tiltRefs?: {
    shadow: React.RefObject<HTMLDivElement | null>;
    thread: React.RefObject<SVGSVGElement | null>;
  };
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.borderBoxSize?.[0];
      const w = Math.round(box ? box.inlineSize : el.offsetWidth);
      const h = Math.round(box ? box.blockSize : el.offsetHeight);
      setSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const outline = useMemo(() => (size ? wobblyTagPath(size.w, size.h, seed) : null), [size, seed]);

  return (
    <div ref={boxRef} className={`${styles.tag} ${className}`}>
      <div aria-hidden="true" className={styles.contact}>
        <div className={styles.shadowShape} />
      </div>
      <div aria-hidden="true" className={styles.shadow} ref={tiltRefs?.shadow}>
        <div className={styles.shadowShape} />
      </div>

      <ThreadStrand part="back" />
      <div aria-hidden="true" className={styles.paper} />

      {size && outline ? (
        <svg
          aria-hidden="true"
          className={styles.outline}
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w} ${size.h}`}
        >
          <defs>
            <clipPath id={`clip-${uid}`}>
              <path d={outline} />
            </clipPath>
            {/* paper fibre: faint bark speckle, static (rasterised once) */}
            <filter id={`grain-${uid}`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" stitchTiles="stitch" />
              <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1.6 0 -0.82" result="speck" />
              <feFlood style={{ floodColor: "var(--bark-deep)" }} />
              <feComposite in2="speck" operator="in" />
            </filter>
          </defs>
          <rect
            width={size.w}
            height={size.h}
            filter={`url(#grain-${uid})`}
            clipPath={`url(#clip-${uid})`}
            opacity="0.32"
          />
          {/* reinforcement ring round the hole, like a real luggage tag */}
          <path
            fillRule="evenodd"
            d={ringPath(size.w / 2, HOLE_Y, HOLE_R + 6, HOLE_R + 0.5)}
            fill="var(--kraft-deep)"
          />
          <circle cx={size.w / 2} cy={HOLE_Y} r={HOLE_R + 6} fill="none" stroke="var(--kraft-line)" strokeWidth="1" />
          <circle cx={size.w / 2} cy={HOLE_Y} r={HOLE_R} fill="none" stroke="var(--ink)" strokeWidth="1.2" opacity="0.85" />
          <path
            d={outline}
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.25"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="0.82"
          />
        </svg>
      ) : null}

      <div className={`${styles.content} flex h-full flex-col`}>{children}</div>
      <ThreadStrand part="front" svgRef={tiltRefs?.thread} />
    </div>
  );
}

function ringPath(cx: number, cy: number, outer: number, inner: number) {
  const c = (r: number) =>
    `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`;
  return `${c(outer)} ${c(inner)}`;
}

/**
 * Yarn loop through the hole. Origin (0,0) = hole centre.
 * Back strand runs behind the paper (visible through the hole and above the tag);
 * front strand wraps over the lower lip of the hole. They meet in a knot above.
 */
function ThreadStrand({ part, svgRef }: { part: "back" | "front"; svgRef?: React.Ref<SVGSVGElement> }) {
  // The tag hangs from the loop, so the yarn bears on the TOP lip of the hole:
  // front strand dips into the hole there, back strand climbs up behind the paper.
  const back = "M-1 -3.2 C -3.4 -19, -18.6 -35, -13.4 -58 C -10.4 -71, -4.8 -80, -1 -84";
  const front = "M1 -3.2 C 3.4 -18, 17.8 -34, 14.2 -56.5 C 12.2 -70, 5.4 -80, 1.2 -84";
  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      viewBox="-32 -100 64 110"
      className={part === "back" ? styles.threadBack : styles.threadFront}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {part === "back" ? (
        <>
          <path d={back} stroke="var(--sea-deep)" strokeWidth="2.8" />
          <path d={back} stroke="var(--sea)" strokeWidth="1.2" strokeDasharray="2.2 2.6" opacity="0.85" />
        </>
      ) : (
        <>
          <path d={front} stroke="var(--sea)" strokeWidth="2.8" />
          {/* ply twist: short darker dashes read as spun yarn, not a vector line */}
          <path d={front} stroke="var(--sea-deep)" strokeWidth="0.9" strokeDasharray="1.4 3.2" opacity="0.7" />
          {/* loose ends hang down from the knot */}
          <path d="M-1.6 -86 C -7.4 -87, -12.4 -82.6, -14 -74.4" stroke="var(--sea)" strokeWidth="2.3" />
          <path d="M1.8 -86 C 8 -86.6, 13.2 -81.8, 14.6 -73.6" stroke="var(--sea)" strokeWidth="2.3" />
          <path d="M-14 -74.4 l -0.4 1.8 M14.6 -73.6 l 0.5 1.7" stroke="var(--sea-deep)" strokeWidth="1" />
          {/* the knot */}
          <path
            d="M-3.6 -85.2 c 0.4 -3.4 6.6 -4 7.2 -0.6 c 0.4 3 -6.2 4 -7.2 0.6 z"
            fill="var(--sea)"
            stroke="var(--sea-deep)"
            strokeWidth="1.1"
          />
          <path d="M-1.6 -86.4 c 1 0.9 2.2 1.1 3.4 0.4" stroke="var(--sea-deep)" strokeWidth="0.8" />
        </>
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ order similar */

/** Contract with CustomOrder: prefill the message, then bring the form into view. */
export function orderSimilar(name: string, colour: string | null) {
  window.dispatchEvent(new CustomEvent("order:similar", { detail: { name, colour } }));
  const target = document.getElementById("na-zamowienie");
  if (!target) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  const focusEl =
    target.querySelector<HTMLElement>("[data-order-focus]") ??
    target.querySelector<HTMLElement>("h2") ??
    target;
  if (!focusEl.hasAttribute("tabindex") && !focusEl.matches("a,button,input,select,textarea")) {
    focusEl.setAttribute("tabindex", "-1");
  }
  focusEl.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ photo */

function RevealImage({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="img-reveal absolute inset-0" data-loaded={loaded ? "true" : undefined}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className="object-cover"
        onLoad={() => setLoaded(true)}
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) setLoaded(true);
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ ProductTag */

export function ProductTag({ product, index }: { product: PublicProduct; index: number }) {
  const { name, status, isExample } = product;
  const sold = status === "sold";
  const custom = status === "custom";
  const nameId = `produkt-${product.id}`;
  const reduce = useReducedMotion();

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const photoBtnRef = useRef<HTMLButtonElement>(null);

  /* ---------- desktop tilt (fine pointer only, rAF-throttled) ---------- */
  const tiltRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<SVGSVGElement>(null);
  const tiltOn = useRef(false);
  const rect = useRef<DOMRect | null>(null);
  const pos = useRef({ x: 0, y: 0 });
  const frame = useRef(0);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      tiltOn.current = fine.matches && !rm.matches;
    };
    update();
    fine.addEventListener("change", update);
    rm.addEventListener("change", update);
    return () => {
      fine.removeEventListener("change", update);
      rm.removeEventListener("change", update);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const applyTilt = useCallback(() => {
    frame.current = 0;
    const el = tiltRef.current;
    if (!el) return;
    const { x, y } = pos.current;
    el.style.transform = `perspective(1100px) rotateX(${(-y * TILT_MAX).toFixed(2)}deg) rotateY(${(x * TILT_MAX).toFixed(2)}deg)`;
    if (shadowRef.current)
      shadowRef.current.style.transform = `translate3d(${(-x * 8).toFixed(1)}px, ${(9 - y * 5).toFixed(1)}px, 0)`;
    if (threadRef.current)
      threadRef.current.style.transform = `translate3d(${(-x * 1.6).toFixed(1)}px, ${(-y * 1.2).toFixed(1)}px, 0)`;
  }, []);

  const onPointerEnter = (e: React.PointerEvent) => {
    if (!tiltOn.current || e.pointerType !== "mouse" || !tiltRef.current) return;
    rect.current = tiltRef.current.getBoundingClientRect();
    const t = "transform 160ms var(--ease-out)";
    tiltRef.current.style.transition = t;
    if (shadowRef.current) shadowRef.current.style.transition = t;
    if (threadRef.current) threadRef.current.style.transition = t;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!tiltOn.current || e.pointerType !== "mouse") return;
    const r = rect.current ?? tiltRef.current?.getBoundingClientRect();
    if (!r) return;
    rect.current = r;
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    pos.current = {
      x: clamp(((e.clientX - r.left) / r.width) * 2 - 1),
      y: clamp(((e.clientY - r.top) / r.height) * 2 - 1),
    };
    if (!frame.current) frame.current = requestAnimationFrame(applyTilt);
  };
  const onPointerLeave = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    rect.current = null;
    const t = "transform 520ms var(--ease-out)";
    const el = tiltRef.current;
    if (el) {
      el.style.transition = t;
      // "none" at rest: no lingering 3D layer, text stays crisp.
      el.style.transform = "none";
    }
    if (shadowRef.current) {
      shadowRef.current.style.transition = t;
      shadowRef.current.style.transform = SHADOW_REST;
    }
    if (threadRef.current) {
      threadRef.current.style.transition = t;
      threadRef.current.style.transform = "none";
    }
  };

  /* ---------- content ---------- */
  const images = product.images.slice(0, 3);
  const main = images[0] ?? null;
  const photoCount = Math.max(images.length, 1);

  const details: { label: string; value: string }[] = [];
  if (product.yarn) details.push({ label: "Włóczka", value: product.yarn });
  if (product.size) details.push({ label: "Rozmiar", value: product.size });
  if (product.hours !== null && product.hours > 0) details.push({ label: "Czas pracy", value: formatHours(product.hours) });

  const stampDelay = 0.15 + (index % 3) * 0.08;

  return (
    <div
      ref={tiltRef}
      className="flex h-full flex-col"
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <TagShape seed={product.id} className="flex-1" tiltRefs={{ shadow: shadowRef, thread: threadRef }}>
        <article aria-labelledby={nameId} className="flex h-full flex-col px-4 pb-5 pt-[52px] sm:px-5">
          {/* Photo → lightbox */}
          <button
            ref={photoBtnRef}
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-haspopup="dialog"
            aria-label={`Powiększ zdjęcia: ${name}${photoCount > 1 ? ` (${photoCount})` : ""}`}
            className="group relative block w-full cursor-zoom-in overflow-hidden bg-paper-deep text-left outline-offset-4 ring-1 ring-kraft-line"
          >
            <div className={sold ? "opacity-50" : undefined}>
              {main?.url ? (
                <div className="relative" style={{ aspectRatio: "4 / 5" }}>
                  <RevealImage
                    src={main.url}
                    alt={main.alt}
                    sizes="(min-width: 1024px) 340px, (min-width: 640px) 45vw, 90vw"
                  />
                </div>
              ) : (
                <PlaceholderImage
                  src={null}
                  alt={main?.alt ?? name}
                  ratio="4 / 5"
                  shot="F3"
                  label="zdjęcie produktu, płasko na lnie"
                  tone="mist"
                />
              )}
            </div>
            {photoCount > 1 ? (
              <span
                aria-hidden="true"
                className="tabular absolute bottom-2.5 left-2.5 rounded-[2px] bg-paper/95 px-2 py-0.5 text-[0.8125rem] font-medium text-ink shadow-warm-sm"
              >
                1 / {photoCount}
              </span>
            ) : null}
            {sold ? (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 bottom-3 block"
                initial={{ scale: 1.25, rotate: -18, opacity: 0 }}
                whileInView={{ scale: 1, rotate: -9, opacity: 1 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : {
                        scale: { type: "spring", stiffness: 520, damping: 22, mass: 0.9, delay: stampDelay },
                        rotate: { type: "spring", stiffness: 380, damping: 18, delay: stampDelay },
                        opacity: { duration: 0.12, delay: stampDelay },
                      }
                }
              >
                <SoldStampArt size={140} />
              </motion.span>
            ) : null}
          </button>

          {/* Handwritten status */}
          <p className="t-hand mt-4 -rotate-[1.5deg] origin-left">{publicStatusLabel[status]}</p>

          <h3 id={nameId} className="t-h3 mt-1 text-ink">
            {name}
          </h3>

          {sold ? (
            <p className="mt-2 text-ink-soft">Ta rzecz ma już nowy dom.</p>
          ) : (
            <p className="tabular mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-serif text-[1.375rem] font-semibold leading-none text-ink">
              <span>
                <span className="sr-only">Cena: </span>
                {formatPrice(product.priceGrosze)}
              </span>
              {isExample ? <Przyklad /> : null}
            </p>
          )}

          {details.length > 0 ? (
            <dl className="mt-4 border-t border-dashed border-kraft-line">
              {details.map((d) => (
                <div
                  key={d.label}
                  className="flex items-baseline justify-between gap-4 border-b border-dashed border-kraft-line py-2"
                >
                  <dt className="t-small shrink-0 text-ink-soft">{d.label}</dt>
                  <dd className="t-small text-right text-ink">
                    {d.value}
                    {isExample ? (
                      <>
                        {" "}
                        <Przyklad className="ml-0.5" />
                      </>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}

          <div className="mt-auto pt-5">
            {sold ? (
              <button
                type="button"
                className="btn btn-secondary btn-block min-h-12"
                onClick={() => orderSimilar(name, product.colour)}
                aria-label={`Zamów podobną: ${name}. Przejdź do zamówienia.`}
              >
                Zamów podobną
              </button>
            ) : custom ? (
              <button
                type="button"
                className="btn btn-primary btn-block min-h-12"
                onClick={() => orderSimilar(name, product.colour)}
                aria-label={`Zamów: ${name}. Przejdź do zamówienia.`}
              >
                Zamów
              </button>
            ) : (
              <>
                <a
                  href={product.vintedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-block min-h-12"
                  aria-label={`Kup na Vinted: ${name} (otwiera Vinted w nowej karcie)`}
                >
                  Kup na Vinted
                  <NewTabMark />
                </a>
                {isExample ? (
                  <p className="t-caption mt-2 text-center text-ink-soft">
                    Przykładowy link, prowadzi na stronę główną Vinted.
                  </p>
                ) : null}
              </>
            )}
          </div>
        </article>
      </TagShape>

      <Lightbox
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        name={name}
        images={images}
        returnFocusRef={photoBtnRef}
      />
    </div>
  );
}

/** Small hand-drawn "opens elsewhere" arrow (decorative). */
function NewTabMark() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" className="shrink-0">
      <path
        d="M4.2 9.9 L10.1 3.9 M5.6 3.6 c1.6 -.1 3.2 -.2 4.6 .2 c.3 1.5 .3 3 .2 4.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
