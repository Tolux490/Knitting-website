"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/*
 * THE YARN THREAD
 * -----------------------------------------------------------------------
 * One continuous sea-blue thread down the left gutter of the whole page.
 * It starts at the hero hat's loose end, ties a small loop beside every
 * section heading and ends wound into the footer yarn ball.
 *
 * DOM contract (see src/app/page.tsx):
 *   [data-thread-start]  start point (hat's loose end)
 *   [data-thread-loop]   section headings: a loop at the heading's height, in the gutter
 *   [data-thread-end]    end point (footer yarn ball centre)
 *   "hat:drawn" event / <html data-hat-drawn>: the thread stays rolled up until then
 *
 * Performance rules:
 *   - The path is built from DOM anchors only on mount, on body resize
 *     (ResizeObserver, debounced) and when fonts finish loading. Never on scroll.
 *   - Scroll only reads window.scrollY and writes stroke-dashoffset inside rAF.
 *     No layout reads in the scroll path.
 *   - The overlay is absolutely positioned in the page wrapper, 100% wide with
 *     overflow hidden, pointer-events none, aria-hidden: it can never cause
 *     sideways scroll or cover a button.
 *   - z-index 5: above section backgrounds (kraft / mist panels are
 *     positioned), below the footer yarn ball (z-10), sticky CTA and menu.
 *
 * Reduced motion: the thread is drawn completely and never moves.
 *
 * ---- v1.1 HOOK: sister's sliding character (NOT built in v1) -------------
 * The character should ride the thread. In `tick()` below, after the
 * dashoffset write, read `pathRef.current.getPointAtLength(drawn)` (the tip
 * of the drawn thread) and move the character there with a transform. Pause
 * it at loops (their lengths can be stored in `buildThread` next to the
 * points) and land it on the footer ball when `drawn >= total`. Reduced
 * motion: place it in the footer, still. Nothing here renders it yet.
 * ---------------------------------------------------------------------------
 */

type Pt = { x: number; y: number };
type Geometry = { d: string; width: number; height: number; stroke: number };

/** Initial (undrawn) dash; the real values are written imperatively after measuring. */
const HIDDEN_DASH = { strokeDasharray: "1 99999", strokeDashoffset: 1 } as const;

/** How far below the top of the viewport the thread is drawn (share of viewport height). */
const DRAW_LINE = 0.75;

/** Gentle irregularity so long runs look hand-laid, not ruled. Deterministic by y. */
const wobble = (y: number) => 1.5 * Math.sin(y / 173) + 0.7 * Math.sin(y / 61 + 1.3);

/**
 * Centripetal Catmull–Rom through the points, as cubic Béziers.
 * Centripetal (alpha 0.5) never overshoots into extra loops or cusps, even
 * where tightly spaced loop points meet long straight runs.
 */
function smoothPath(p: Pt[]): string {
  if (p.length < 2) return "";
  const f = (n: number) => Math.round(n * 10) / 10;
  let d = `M${f(p[0].x)} ${f(p[0].y)}`;
  const dist = (a: Pt, b: Pt) => Math.max(1e-4, Math.sqrt(Math.hypot(a.x - b.x, a.y - b.y)));
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const d1 = dist(p0, p1);
    const d2 = dist(p1, p2);
    const d3 = dist(p2, p3);
    const a1 = d1 * d1;
    const a2 = d2 * d2;
    const a3 = d3 * d3;
    const c1 =
      p0 === p1
        ? p1
        : {
            x: (a1 * p2.x - a2 * p0.x + (2 * a1 + 3 * d1 * d2 + a2) * p1.x) / (3 * d1 * (d1 + d2)),
            y: (a1 * p2.y - a2 * p0.y + (2 * a1 + 3 * d1 * d2 + a2) * p1.y) / (3 * d1 * (d1 + d2)),
          };
    const c2 =
      p3 === p2
        ? p2
        : {
            x: (a3 * p1.x - a2 * p3.x + (2 * a3 + 3 * d3 * d2 + a2) * p2.x) / (3 * d3 * (d3 + d2)),
            y: (a3 * p1.y - a2 * p3.y + (2 * a3 + 3 * d3 * d2 + a2) * p2.y) / (3 * d3 * (d3 + d2)),
          };
    d += ` C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d;
}

/** Points of a straight-ish run down the gutter from y0 to y1 (exclusive), every ~200px. */
function run(gx: number, y0: number, y1: number, out: Pt[]) {
  const span = y1 - y0;
  if (span <= 0) return;
  const steps = Math.floor(span / 200);
  for (let i = 1; i <= steps; i++) {
    const y = y0 + (span * i) / (steps + 1);
    out.push({ x: gx + wobble(y), y });
  }
}

/** Measure anchors and build the thread. Called on mount / resize only. */
function buildThread(overlay: HTMLElement): Geometry | null {
  const start = document.querySelector("[data-thread-start]");
  if (!start) return null;
  const box = overlay.getBoundingClientRect();
  const width = overlay.clientWidth;
  const height = overlay.clientHeight;
  const at = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, h: r.height, w: r.width };
  };

  const gutter = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--gutter")) || 24;
  const container = Math.min(width, 1120 + gutter * 2);
  const contentLeft = (width - container) / 2 + gutter;
  const mobile = width < 768;
  const gx = mobile ? 9 : contentLeft - Math.min(30, gutter * 0.55);
  const loopR = mobile ? 4.4 : width < 1024 ? 6.5 : 9.5;
  const stroke = mobile ? 1.5 : width < 1024 ? 2 : 2.25;

  const s = at(start);
  const endEl = document.querySelector("[data-thread-end]");
  const e = endEl ? at(endEl) : { x: gx, y: height - 24, h: 0, w: 0 };

  const pts: Pt[] = [];
  // 1. the loose end hangs from the hat, then swings out to the gutter
  pts.push({ x: s.x, y: s.y });
  // (it leaves the hat leftwards fast, so it never brushes the headline below)
  pts.push({ x: s.x - 5, y: s.y + 11 });
  pts.push({ x: gx + (s.x - gx) * 0.3, y: s.y + 42 });
  let y = s.y + 110;
  pts.push({ x: gx + wobble(y), y });

  // 2. down the gutter, tying a loop beside each section heading
  const loops = Array.from(document.querySelectorAll("[data-thread-loop]"))
    .map((el) => {
      const heading = el.querySelector("h1, h2, h3") ?? el;
      const r = heading.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return null; // hidden
      return r.top + r.height / 2 - box.top;
    })
    .filter((v): v is number => v !== null)
    .sort((a, b) => a - b);

  const endRunY = e.y - 150;
  for (const ly of loops) {
    if (ly < y + loopR * 6 || ly > endRunY - loopR * 6) continue;
    run(gx, y, ly - loopR * 3.2, pts);
    const k = loopR;
    pts.push({ x: gx + wobble(ly), y: ly - 3.2 * k });
    pts.push({ x: gx + 1.3 * k, y: ly + 0.85 * k });
    pts.push({ x: gx + 2.15 * k, y: ly - 0.25 * k });
    pts.push({ x: gx + 1.0 * k, y: ly - 1.2 * k });
    pts.push({ x: gx - 0.2 * k, y: ly + 0.3 * k });
    pts.push({ x: gx + wobble(ly + 3 * k), y: ly + 3 * k });
    y = ly + 3 * k;
  }

  // 3. into the footer yarn ball
  if (endRunY > y) {
    run(gx, y, endRunY, pts);
    pts.push({ x: gx + wobble(endRunY), y: endRunY });
  }
  pts.push({ x: gx + (e.x - gx) * 0.18, y: e.y - 62 });
  pts.push({ x: gx + (e.x - gx) * 0.6, y: e.y - 14 });
  pts.push({ x: e.x, y: e.y });

  return { d: smoothPath(pts), width, height, stroke };
}

export function ThreadLine() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [geo, setGeo] = useState<Geometry | null>(null);

  /* Live drawing state, kept out of React so scrolling never re-renders. */
  const live = useRef({
    reduced: false,
    hatDrawn: false,
    total: 0,
    drawn: 0,
    /** max y reached by the path at each sampled length (monotonic), for y → length lookup */
    ys: new Float32Array(0),
    sampleStep: 8,
    raf: 0,
    lastT: 0,
    viewportH: 0,
    /** cached at rebuild time so the scroll path never reads layout */
    docH: 0,
    top: 0,
  });

  // ---- build / rebuild geometry (mount, resize, fonts) -------------------
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    live.current.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    live.current.hatDrawn = document.documentElement.dataset.hatDrawn === "true";

    let timer = 0;
    const rebuild = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        live.current.viewportH = window.innerHeight;
        const next = buildThread(overlay);
        setGeo((prev) => (prev && next && prev.d === next.d && prev.height === next.height ? prev : next));
      }, 120);
    };
    rebuild();
    const ro = new ResizeObserver(rebuild);
    ro.observe(document.body);
    document.fonts?.ready.then(rebuild).catch(() => {});
    window.addEventListener("load", rebuild);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      window.removeEventListener("load", rebuild);
    };
  }, []);

  // ---- after each geometry change: measure length, sample y → length -----
  // (layout effect: the new path never paints fully drawn for a frame)
  useLayoutEffect(() => {
    const path = pathRef.current;
    const s = live.current;
    if (!path || !geo) return;
    const total = path.getTotalLength();
    const step = Math.max(6, total / 1500);
    const n = Math.ceil(total / step) + 1;
    const ys = new Float32Array(n);
    let max = -Infinity;
    for (let i = 0; i < n; i++) {
      max = Math.max(max, path.getPointAtLength(Math.min(total, i * step)).y);
      ys[i] = max;
    }
    s.total = total;
    s.ys = ys;
    s.docH = document.documentElement.scrollHeight;
    s.top = overlayRef.current ? overlayRef.current.getBoundingClientRect().top + window.scrollY : 0;
    s.sampleStep = step;
    s.drawn = Math.min(s.drawn, total);
    path.style.strokeDasharray = `${total} ${total + 10}`;
    if (s.reduced) {
      s.drawn = total;
      path.style.strokeDashoffset = "0";
      return;
    }
    path.style.strokeDashoffset = `${total - s.drawn}`;
    window.dispatchEvent(new Event("thread:rebuilt"));
  }, [geo]);

  // ---- scroll → dashoffset (rAF, eased) ----------------------------------
  useEffect(() => {
    const s = live.current;
    if (s.reduced) return;

    const targetLength = () => {
      if (!s.hatDrawn || s.total === 0) return 0;
      const scrollY = window.scrollY;
      const docBottom = s.ys.length ? s.ys[s.ys.length - 1] : 0;
      // at the very bottom of the page, finish the thread into the ball
      if (scrollY + s.viewportH >= s.docH - 4) return s.total;
      const targetY = scrollY + s.viewportH * DRAW_LINE - s.top;
      if (targetY >= docBottom) return s.total;
      // binary search the first sample whose max-y reaches targetY
      let lo = 0;
      let hi = s.ys.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (s.ys[mid] < targetY) lo = mid + 1;
        else hi = mid;
      }
      return Math.min(s.total, lo * s.sampleStep);
    };

    const tick = (t: number) => {
      const path = pathRef.current;
      const dt = s.lastT ? Math.min(64, t - s.lastT) : 16.7;
      s.lastT = t;
      const target = targetLength();
      const diff = target - s.drawn;
      // ease toward the target: slow, yarn-like unrolling, never a jump
      const k = 1 - Math.pow(1 - 0.085, dt / 16.7);
      s.drawn = Math.abs(diff) < 0.6 ? target : s.drawn + diff * k;
      if (path) path.style.strokeDashoffset = `${s.total - s.drawn}`;
      // (v1.1 character hook: read path.getPointAtLength(s.drawn) here)
      if (s.drawn !== target) {
        s.raf = requestAnimationFrame(tick);
      } else {
        s.raf = 0;
        s.lastT = 0;
      }
    };
    const kick = () => {
      if (!s.raf) s.raf = requestAnimationFrame(tick);
    };
    const onHat = () => {
      s.hatDrawn = true;
      kick();
    };
    const onResize = () => {
      s.viewportH = window.innerHeight;
      kick();
    };

    // Safety net: if the hat never reports (e.g. no hero on the page), start anyway.
    const fallback = window.setTimeout(onHat, 5000);
    if (s.hatDrawn) kick();
    window.addEventListener("hat:drawn", onHat);
    window.addEventListener("thread:rebuilt", kick);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(fallback);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      window.removeEventListener("hat:drawn", onHat);
      window.removeEventListener("thread:rebuilt", kick);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div ref={overlayRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      {geo ? (
        <svg width={geo.width} height={geo.height} className="absolute top-0 left-0 block" focusable="false">
          <path
            ref={pathRef}
            d={geo.d}
            fill="none"
            stroke="var(--sea)"
            strokeWidth={geo.stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={HIDDEN_DASH}
          />
        </svg>
      ) : null}
    </div>
  );
}
